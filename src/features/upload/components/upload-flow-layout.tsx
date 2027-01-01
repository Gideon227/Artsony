'use client'
import React from 'react'
import UploadArtIndex from './upload-art';

interface SplitFlowLayoutProps {
    currentStepIndex: number;
    flowComponents: React.ReactNode;
    leftWorkspace?: React.ReactNode; 
}

export default function UploadFlowLayout({ 
    currentStepIndex, 
    flowComponents,
    leftWorkspace 
}: SplitFlowLayoutProps) {
    
    // Safety check to prevent index out of bounds crashes
    const ActiveStepComponent = flowComponents || null;

    return (
        <div className="h-full w-full bg-white flex flex-col overflow-hidden">
            <div className="h-full w-full px-4 py-4 lg:px-8 lg:py-8 flex flex-col lg:flex-row gap-8 overflow-hidden">
                
                {/* Left Workspace */}
                <div className="w-full min-w-0 lg:h-screen lg:flex-1 lg:overflow-y-auto scrollbar-hide">
                    {!leftWorkspace ? <UploadArtIndex /> : leftWorkspace }
                </div>
                
                <div className="w-full shrink-0 pb-28 lg:h-screen lg:w-md lg:overflow-y-auto lg:pb-12 lg:[&>*]:min-h-full scrollbar-hide">
                    {ActiveStepComponent}
                </div>

            </div>
        </div>
    );
}