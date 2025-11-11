import React from 'react';

interface WelcomePanelProps {
    onNewComplaintClick: () => void;
}

export const WelcomePanel: React.FC<WelcomePanelProps> = ({ onNewComplaintClick }) => {
    return (
        <div className="h-full flex flex-col items-center justify-center text-center p-4 animate-fade-in">
            <div className="bg-gray-900/50 p-8 rounded-full border border-gray-800 mb-6">
                <span className="text-6xl">🐕‍🦺</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-100 mb-3">
                Bem-vindo à Central de Denúncias
            </h2>
            <p className="text-gray-400 max-w-xl mx-auto mb-8">
                Utilize os botões no cabeçalho para registrar uma nova denúncia ou para visualizar os envios recentes.
            </p>
            <button
                onClick={onNewComplaintClick}
                className="flex items-center gap-2 px-6 py-3 bg-red-600/90 hover:bg-red-500 text-white text-lg font-bold rounded-full shadow-lg shadow-red-900/20 transition-all hover:scale-105 active:scale-95"
            >
                <span>🚨</span>
                <span>Registrar Nova Denúncia</span>
            </button>
        </div>
    );
};