import { useEffect, useRef, useCallback } from 'react'
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { v4 as uuidv4 } from 'uuid'
import { messagingService } from '@/services/messaging.service'
import { blockService } from '@/services/block.service'
import { BLOCK_KEYS } from '@/hooks/use-blocks'
import { useMessagingStore } from '@/store/messaging.store'
import { useToast } from '@/components/ui/toaster'
import { QUERY_KEYS } from '@/constants'
import type { MessageWithSender, CursorPage, ConversationSummary, SendMessageInput, WsNewMessageEvent, WsMessageReadEvent } from '@/types/messaging'

// ── useMessages: infinite cursor-paginated messages with WS live updates ──────

export function useMessages(conversationId: string) {
  const queryClient = useQueryClient()
  const { subscribe, sendRaw, status } = useMessagingStore()

  const query = useInfiniteQuery({
    queryKey: QUERY_KEYS.messages(conversationId),
    queryFn: ({ pageParam }) =>
      messagingService.getMessages(conversationId, pageParam as string | undefined),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.has_more ? lastPage.next_cursor ?? undefined : undefined,
    enabled: !!conversationId,
  })

  // The server only pushes events for conversations this socket has joined,
  // and a reconnect starts with none.
  useEffect(() => {
    if (!conversationId || status !== 'connected') return
    sendRaw({ event: 'conversation:join', conversation_id: conversationId })
  }, [conversationId, status, sendRaw])

  // Subscribe to WS new messages and splice into query cache
  useEffect(() => {
    if (!conversationId) return
    const unsub = subscribe((event) => {
      if (event.event === 'message:new' && event.conversation_id === conversationId) {
        const newMsg = event.message
        queryClient.setQueryData(
          QUERY_KEYS.messages(conversationId),
          (old: any) => {
            if (!old) return old
            const firstPage: CursorPage<MessageWithSender> = old.pages[0]
            if (firstPage.items.some((m) => m.id === newMsg.id)) return old
            const tempId = `temp_${event.client_message_id}`
            return {
              ...old,
              pages: [
                { ...firstPage, items: [newMsg, ...firstPage.items.filter((m) => m.id !== tempId)] },
                ...old.pages.slice(1),
              ],
            }
          }
        )
      }
    })
    return unsub
  }, [conversationId, subscribe, queryClient])

  return query
}

// ── useSendMessage: optimistic + WS send ──────────────────────────────────────

export function useSendMessage(conversationId: string) {
  const queryClient = useQueryClient()
  const { sendRaw, status } = useMessagingStore()

  return useMutation({
    mutationFn: async (input: Omit<SendMessageInput, 'conversation_id' | 'sender_id'>) => {
      const { client_message_id } = input

      // Prefer WS send when connected; fall back to REST
      if (status === 'connected') {
        sendRaw({
          event: 'message:send',
          conversation_id: conversationId,
          body: input.body,
          type: input.type ?? 'text',
          ...(input.reply_to_id ? { reply_to_id: input.reply_to_id } : {}),
          client_message_id,
        })
        // WS delivery confirmed via message:new event — no REST call needed
        return null
      }

      // REST fallback
      return messagingService.sendMessage({
        conversation_id: conversationId,
        sender_id: '', // filled server-side from auth
        body: input.body,
        type: input.type ?? 'text',
        client_message_id,
      })
    },
    onMutate: async (input) => {
      // Optimistic insert
      await queryClient.cancelQueries({ queryKey: QUERY_KEYS.messages(conversationId) })
      const snapshot = queryClient.getQueryData(QUERY_KEYS.messages(conversationId))

      const tempMsg: MessageWithSender = {
        id: `temp_${input.client_message_id}`,
        conversation_id: conversationId,
        sender_id: '__me__',
        body: input.body,
        type: input.type ?? 'text',
        reply_to_id: input.reply_to_id ?? null,
        metadata: {},
        is_broadcast_root: false,
        created_at: new Date().toISOString(),
        edited_at: null,
        deleted_at: null,
        sender: { id: '__me__', email: '', display_name: null, avatar_url: null },
      }

      queryClient.setQueryData(QUERY_KEYS.messages(conversationId), (old: any) => {
        if (!old) return old
        const firstPage = old.pages[0]
        return {
          ...old,
          pages: [
            { ...firstPage, items: [tempMsg, ...firstPage.items] },
            ...old.pages.slice(1),
          ],
        }
      })

      // Invalidate conversation list so last_message updates
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.conversations() })

      return { snapshot }
    },
    onSuccess: (saved, input) => {
      if (!saved) return
      const tempId = `temp_${input.client_message_id}`
      queryClient.setQueryData(QUERY_KEYS.messages(conversationId), (old: any) => {
        if (!old) return old
        const [firstPage, ...rest] = old.pages as CursorPage<MessageWithSender>[]
        const items = firstPage!.items.filter((m) => m.id !== tempId && m.id !== saved.id)
        return { ...old, pages: [{ ...firstPage, items: [saved, ...items] }, ...rest] }
      })
    },
    onError: (_err, _input, ctx: any) => {
      if (ctx?.snapshot) {
        queryClient.setQueryData(QUERY_KEYS.messages(conversationId), ctx.snapshot)
      }
    },
  })
}

// ── useMarkRead ────────────────────────────────────────────────────────────────

export function useMarkRead() {
  const { sendRaw, status } = useMessagingStore()
  const queryClient = useQueryClient()

  return useCallback((conversationId: string, upToMessageId: string, userId: string) => {
    if (status === 'connected') {
      sendRaw({ event: 'message:read', conversation_id: conversationId, up_to_message_id: upToMessageId })
    } else {
      void messagingService.markAsRead({ conversation_id: conversationId, user_id: userId, up_to_message_id: upToMessageId })
    }
    // Optimistically zero out unread count in conversations cache
    queryClient.setQueryData(QUERY_KEYS.conversations(), (old: any) => {
      if (!old) return old
      return {
        ...old,
        items: old.items?.map((c: any) =>
          c.id === conversationId ? { ...c, unread_count: 0 } : c
        ),
      }
    })
  }, [sendRaw, status, queryClient])
}

// ── Conversation list item actions (mute, unread, leave/delete, block) ────────

function patchConversation(
  queryClient: ReturnType<typeof useQueryClient>,
  conversationId: string,
  patch: Partial<ConversationSummary>,
) {
  queryClient.setQueriesData({ queryKey: ['conversations'] }, (old: any) => {
    if (!old?.items) return old
    return {
      ...old,
      items: old.items.map((c: ConversationSummary) =>
        c.id === conversationId ? { ...c, ...patch } : c
      ),
    }
  })
}

export function useMuteConversation() {
  const queryClient = useQueryClient()
  const { error } = useToast()

  return useMutation({
    mutationFn: ({ conversationId, muted }: { conversationId: string; muted: boolean }) =>
      messagingService.setMuted(conversationId, muted),
    onMutate: async ({ conversationId, muted }) => {
      patchConversation(queryClient, conversationId, { is_muted: muted })
    },
    onError: (_err, { conversationId, muted }) => {
      patchConversation(queryClient, conversationId, { is_muted: !muted })
      error('Failed to update notification setting')
    },
  })
}

export function useMarkConversationUnread() {
  const queryClient = useQueryClient()
  const { error } = useToast()

  return useMutation({
    mutationFn: (conversationId: string) => messagingService.markUnread(conversationId),
    onMutate: async (conversationId) => {
      patchConversation(queryClient, conversationId, { unread_count: 1 })
    },
    onError: (_err, conversationId) => {
      patchConversation(queryClient, conversationId, { unread_count: 0 })
      error('Failed to mark conversation as unread')
    },
  })
}

export function useLeaveConversation() {
  const queryClient = useQueryClient()
  const { error } = useToast()

  return useMutation({
    mutationFn: (conversationId: string) => messagingService.leaveConversation(conversationId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] })
    },
    onError: () => {
      error('Failed to delete chat', 'Please try again.')
    },
  })
}

export function useBlockUser() {
  const queryClient = useQueryClient()
  const { success, error } = useToast()

  return useMutation({
    mutationFn: (userId: string) => blockService.blockUser(userId),
    onSuccess: (_data, userId) => {
      queryClient.invalidateQueries({ queryKey: BLOCK_KEYS.list() })
      queryClient.invalidateQueries({ queryKey: ['interactionPermissions', userId] })
      success('User blocked')
    },
    onError: () => {
      error('Failed to block user', 'Please try again.')
    },
  })
}

// ── useUserSearch ─────────────────────────────────────────────────────────────

export function useUserSearch(q: string) {
  return useInfiniteQuery({
    queryKey: QUERY_KEYS.userSearch(q),
    queryFn: () => messagingService.searchUsers(q),
    initialPageParam: undefined,
    getNextPageParam: () => undefined,
    enabled: q.trim().length >= 2,
    staleTime: 30_000,
  })
}