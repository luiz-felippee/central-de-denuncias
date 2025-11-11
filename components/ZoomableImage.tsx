

import React, { useState, useRef, useEffect, useCallback } from 'react';

interface ZoomableImageProps {
    src: string;
    alt: string;
    className?: string;
    compareSrc?: string;
    initialScale?: number;
}

export const ZoomableImage: React.FC<ZoomableImageProps> = ({ src, alt, className = '', compareSrc, initialScale = 1 }) => {
    const [scale, setScale] = useState(initialScale);
    const [position, setPosition] = useState({ x: 0, y: 0 });
    const [isDragging, setIsDragging] = useState(false);
    const [isFullScreen, setIsFullScreen] = useState(false);
    
    // Slider state
    const [sliderPos, setSliderPos] = useState(50);
    const [isResizing, setIsResizing] = useState(false);

    const containerRef = useRef<HTMLDivElement>(null);
    const dragStart = useRef({ x: 0, y: 0 });
    const lastPosition = useRef({ x: 0, y: 0 });

    // React to external scale changes (like "Verify Text" button)
    useEffect(() => {
        if (initialScale !== 1) {
             setScale(initialScale);
        }
    }, [initialScale]);

    // Reset state when image source changes
    useEffect(() => {
        setScale(initialScale === 1 ? 1 : initialScale);
        setPosition({ x: 0, y: 0 });
        lastPosition.current = { x: 0, y: 0 };
        setSliderPos(50);
    }, [src, compareSrc, initialScale]);

    // Handle Escape key to exit fullscreen
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && isFullScreen) {
                setIsFullScreen(false);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isFullScreen]);

    // Global event listeners for slider dragging
    useEffect(() => {
        const handleGlobalMove = (e: MouseEvent | TouchEvent) => {
            if (!isResizing || !containerRef.current) return;

            let clientX;
            if (e instanceof MouseEvent) {
                clientX = e.clientX;
            } else {
                clientX = e.touches[0].clientX;
            }

            const rect = containerRef.current.getBoundingClientRect();
            const x = Math.max(0, Math.min(clientX - rect.left, rect.width));
            const percentage = (x / rect.width) * 100;
            setSliderPos(percentage);
        };

        const handleGlobalUp = () => {
            setIsResizing(false);
        };

        if (isResizing) {
            window.addEventListener('mousemove', handleGlobalMove);
            window.addEventListener('touchmove', handleGlobalMove);
            window.addEventListener('mouseup', handleGlobalUp);
            window.addEventListener('touchend', handleGlobalUp);
        }

        return () => {
            window.removeEventListener('mousemove', handleGlobalMove);
            window.removeEventListener('touchmove', handleGlobalMove);
            window.removeEventListener('mouseup', handleGlobalUp);
            window.removeEventListener('touchend', handleGlobalUp);
        };
    }, [isResizing]);

    const handleWheel = useCallback((e: React.WheelEvent) => {
        e.stopPropagation();
        if (e.deltaY !== 0) e.preventDefault();
        
        const delta = -e.deltaY * 0.002;
        const newScale = Math.max(1, Math.min(8, scale + delta));
        
        setScale(newScale);
        if (newScale === 1) {
             setPosition({x:0, y:0});
             lastPosition.current = {x:0, y:0};
        }
    }, [scale]);

    const startDrag = (clientX: number, clientY: number) => {
        if (scale > 1) {
            setIsDragging(true);
            dragStart.current = { x: clientX, y: clientY };
        }
    };

    const handleDrag = (clientX: number, clientY: number) => {
        if (isDragging && scale > 1) {
            const deltaX = clientX - dragStart.current.x;
            const deltaY = clientY - dragStart.current.y;
            
            setPosition({
                x: lastPosition.current.x + deltaX / scale,
                y: lastPosition.current.y + deltaY / scale
            });
        }
    };

    const endDrag = () => {
        if (isDragging) {
            setIsDragging(false);
            lastPosition.current = position;
        }
    };

    const onMouseDown = (e: React.MouseEvent) => { 
        // Only start panning if not clicking the slider handle (handled separately)
        if (!isResizing && (e.target as HTMLElement).closest('.slider-handle') === null) {
            e.preventDefault(); 
            startDrag(e.clientX, e.clientY); 
        }
    };
    const onMouseMove = (e: React.MouseEvent) => { if(isDragging) handleDrag(e.clientX, e.clientY); };
    const onMouseUp = () => endDrag();
    const onMouseLeave = () => endDrag();

    const onTouchStart = (e: React.TouchEvent) => { 
        if (scale > 1 && e.touches.length === 1 && !isResizing && (e.target as HTMLElement).closest('.slider-handle') === null) {
            e.stopPropagation();
            startDrag(e.touches[0].clientX, e.touches[0].clientY);
        }
    };
    const onTouchMove = (e: React.TouchEvent) => {
        if (isDragging && e.touches.length === 1) {
             e.preventDefault();
             handleDrag(e.touches[0].clientX, e.touches[0].clientY);
        }
    };

    const adjustZoom = (delta: number) => {
         const newScale = Math.max(1, Math.min(8, scale + delta));
         setScale(newScale);
         if (newScale === 1) {
             setPosition({x:0, y:0});
             lastPosition.current = {x:0, y:0};
         }
    };

    const toggleFullScreen = (e: React.MouseEvent) => {
        e.stopPropagation();
        setIsFullScreen(!isFullScreen);
    };

    const startResizing = (e: React.MouseEvent | React.TouchEvent) => {
        e.stopPropagation();
        // e.preventDefault(); // Don't prevent default here, might block touch scroll on mobile if not careful
        setIsResizing(true);
    };

    // Keyboard handler for accessibility
    const handleSliderKeyDown = (e: React.KeyboardEvent) => {
        const step = 5; // Percentage to move per key press
        switch (e.key) {
            case 'ArrowLeft':
            case 'ArrowDown':
                e.preventDefault();
                setSliderPos(prev => Math.max(0, prev - step));
                break;
            case 'ArrowRight':
            case 'ArrowUp':
                e.preventDefault();
                setSliderPos(prev => Math.min(100, prev + step));
                break;
            case 'Home':
                e.preventDefault();
                setSliderPos(0);
                break;
            case 'End':
                e.preventDefault();
                setSliderPos(100);
                break;
        }
    };

    return (
        <div 
            ref={containerRef}
            className={`
                group select-none transition-all duration-300
                ${isFullScreen 
                    ? 'fixed inset-0 z-50 bg-black flex items-center justify-center' 
                    : `relative overflow-hidden flex items-center justify-center ${className}`
                }
            `}
            onWheel={handleWheel}
            onMouseDown={onMouseDown}
            onMouseMove={onMouseMove}
            onMouseUp={onMouseUp}
            onMouseLeave={onMouseLeave}
            onTouchStart={onTouchStart}
            onTouchMove={onTouchMove}
            onTouchEnd={endDrag}
            style={{ 
                cursor: scale > 1 ? (isDragging ? 'grabbing' : 'grab') : 'default',
                touchAction: (scale > 1 || isResizing) ? 'none' : 'auto'
            }}
        >
            {/* Image Container with Transform */}
            <div 
                className="relative max-w-full max-h-full transition-transform duration-75 ease-out will-change-transform flex items-center justify-center"
                style={{
                    transform: `scale(${scale}) translate(${position.x}px, ${position.y}px)`
                }}
            >
                {/* Base Image (Result/After) - Always fully rendered underneath */}
                <img
                    src={src}
                    alt={alt}
                    className="max-w-full max-h-full object-contain"
                    draggable={false}
                />

                {/* Comparison Image (Original/Before) - Overlaid and clipped */}
                {compareSrc && (
                    <div 
                        className="absolute inset-0 w-full h-full"
                        style={{
                            clipPath: `inset(0 ${100 - sliderPos}% 0 0)`
                        }}
                    >
                        <img
                            src={compareSrc}
                            alt="Miniatura original"
                            className="w-full h-full object-contain"
                            draggable={false}
                        />
                    </div>
                )}

                 {/* Slider Handle - Only visible if comparing */}
                {compareSrc && (
                    <div
                        className="slider-handle absolute inset-y-0 z-10 cursor-ew-resize focus:outline-none"
                        style={{ left: `${sliderPos}%` }}
                        onMouseDown={startResizing}
                        onTouchStart={startResizing}
                        onKeyDown={handleSliderKeyDown}
                        tabIndex={0}
                        role="slider"
                        aria-label="Comparar antes e depois"
                        aria-valuenow={sliderPos}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        title="Arraste para comparar a imagem original com a transformada"
                    >
                        {/* Vertical Line with focus ring */}
                        <div className="absolute inset-y-0 -ml-px w-0.5 bg-white shadow-[0_0_8px_rgba(0,0,0,0.6)] group-focus:ring-2 group-focus:ring-indigo-500"></div>
                        
                        {/* Circular Handle */}
                        <div className="absolute top-1/2 -translate-y-1/2 -ml-4 w-8 h-8 bg-white rounded-full shadow-lg flex items-center justify-center text-gray-600 focus-visible:ring-4 focus-visible:ring-indigo-500/50">
                             <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5">
                                <path fillRule="evenodd" d="M15.79 14.776c.347.369.828.562 1.326.532a1.5 1.5 0 001.45-1.628l-.387-4.391a2.201 2.201 0 00-.575-1.329l-2.194-2.194c-.667-.667-1.566-.82-2.357-.623-.79.196-1.42.825-1.617 1.616-.196.792-.043 1.691.623 2.357l1.726 1.726zm-11.58 0a1.504 1.504 0 011.326-.532c.502.03.979-.163 1.326-.532l1.726-1.726c.667-.666.82-1.565.624-2.357-.196-.791-.826-1.42-1.617-1.616-.791-.197-1.69.044-2.357.623l-2.194 2.194c-.415.416-.663.972-.575 1.329l-.387 4.391a1.5 1.5 0 001.45 1.628zM4 10a1 1 0 011-1h10a1 1 0 110 2H5a1 1 0 01-1-1z" clipRule="evenodd" />
                            </svg>
                        </div>
                    </div>
                )}
            </div>

            {/* Close Fullscreen Button (Top Right) */}
            {isFullScreen && (
                <button
                    onClick={toggleFullScreen}
                    className="absolute top-6 right-6 p-2 bg-black/50 hover:bg-white/20 text-white/70 hover:text-white rounded-full backdrop-blur-md transition-all z-20"
                    title="Sair da Tela Cheia (Esc)"
                    aria-label="Sair da Tela Cheia"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
            )}

            {/* Floating Zoom Controls */}
            <div 
                className={`absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-3 py-2 bg-gray-950/80 backdrop-blur-md rounded-full border border-white/10 shadow-2xl transition-all duration-300 z-20
                ${(scale > 1 || isFullScreen) ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 group-hover:opacity-100 group-hover:translate-y-0 pointer-events-none group-hover:pointer-events-auto'}`}
            >
                <button 
                    onClick={(e) => {e.stopPropagation(); adjustZoom(-0.5)}} 
                    className="p-1.5 text-gray-300 hover:text-white hover:bg-white/10 rounded-full transition-colors disabled:opacity-30" 
                    disabled={scale <= 1}
                    title="Diminuir Zoom"
                    aria-label="Diminuir Zoom"
                >
                     <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5"><path fillRule="evenodd" d="M4 10a1 1 0 011-1h10a1 1 0 110 2H5a1 1 0 01-1-1z" clipRule="evenodd" /></svg>
                </button>
                
                <span className="text-xs font-semibold text-white min-w-[3.5ch] text-center tabular-nums">
                    {Math.round(scale * 100)}%
                </span>
                
                <button 
                    onClick={(e) => {e.stopPropagation(); adjustZoom(0.5)}} 
                    className="p-1.5 text-gray-300 hover:text-white hover:bg-white/10 rounded-full transition-colors disabled:opacity-30" 
                    disabled={scale >= 8}
                    title="Aumentar Zoom"
                    aria-label="Aumentar Zoom"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5"><path d="M10.75 4.75a.75.75 0 00-1.5 0v4.5h-4.5a.75.75 0 000 1.5h4.5v4.5a.75.75 0 001.5 0v-4.5h4.5a.75.75 0 000-1.5h-4.5v-4.5z" /></svg>
                </button>

                 <div className="w-px h-5 bg-white/20 mx-1.5"></div>
                 
                 {/* Fullscreen Toggle */}
                 <button
                    onClick={toggleFullScreen}
                    className="p-1.5 text-gray-300 hover:text-white hover:bg-white/10 rounded-full transition-colors"
                    title={isFullScreen ? "Sair da Tela Cheia" : "Tela Cheia"}
                    aria-label={isFullScreen ? "Sair da Tela Cheia" : "Tela Cheia"}
                 >
                    {isFullScreen ? (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 9L4 14m0 0l5 5m-5-5h16" className="hidden"/>
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
                        </svg>
                    ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
                        </svg>
                    )}
                 </button>

                 {scale > 1 && (
                     <button 
                        onClick={(e) => {e.stopPropagation(); setScale(1); setPosition({x:0,y:0}); lastPosition.current={x:0,y:0}}} 
                        className="ml-1 p-1.5 text-gray-300 hover:text-red-400 hover:bg-white/10 rounded-full transition-colors" 
                        title="Resetar Zoom"
                        aria-label="Resetar Zoom"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5"><path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" /></svg>
                     </button>
                 )}
            </div>
        </div>
    );
};