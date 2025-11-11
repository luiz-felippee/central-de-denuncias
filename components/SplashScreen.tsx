import React from 'react';

const policeDogImage = 'https://storage.googleapis.com/gemini-prompt-gallery-prod-public/i1_2024-07-08T17-57-19-455447.png';

export const SplashScreen: React.FC = () => {
    return (
        <div className="h-full flex flex-col items-center justify-center bg-gray-950 text-center p-4 animate-fade-in">
            <div className="relative">
                <img 
                    src={policeDogImage}
                    alt="Mascote Policial" 
                    className="w-64 h-auto object-contain animate-pulse-slow drop-shadow-2xl"
                />
            </div>
            <div className="mt-8 flex items-center gap-3 text-gray-400">
                <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span className="text-lg font-medium tracking-wider">Carregando...</span>
            </div>
        </div>
    );
};