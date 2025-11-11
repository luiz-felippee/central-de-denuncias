import React, { useState } from 'react';
import { generateImage } from '../services/geminiService';

export const ImageGenerator: React.FC = () => {
    const [prompt, setPrompt] = useState('um cachorro vestido de policia');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [resultImage, setResultImage] = useState<string | null>(null);

    const handleGenerate = async () => {
        if (!prompt.trim() || isLoading) {
            return;
        }
        setIsLoading(true);
        setError(null);
        setResultImage(null);

        try {
            const image = await generateImage({ prompt });
            setResultImage(image);
        } catch (err: any) {
            setError(err.message || 'Ocorreu um erro ao gerar a imagem. Verifique sua conexão e tente novamente.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="space-y-6 animate-fade-in">
            <div>
                <h3 className="text-lg font-semibold text-gray-200 flex items-center gap-2 mb-4">
                    <span className="text-xl">🎨</span> Gerador de Imagens com IA
                </h3>
                <p className="text-sm text-gray-400 mb-4">
                    Descreva em detalhes a imagem que você deseja criar. O modelo Imagen 4 irá gerar uma imagem de alta qualidade com base no seu texto.
                </p>
                <textarea
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder="Ex: um astronauta surfando em uma onda cósmica em estilo vaporwave..."
                    className="w-full h-28 px-4 py-3 bg-gray-900 border border-gray-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none text-white placeholder-gray-600 resize-y"
                    disabled={isLoading}
                />
            </div>

            <button
                onClick={handleGenerate}
                disabled={isLoading || !prompt.trim()}
                className={`
                    w-full py-4 px-6 rounded-xl font-bold text-lg flex items-center justify-center gap-3 transition-all
                    ${(isLoading || !prompt.trim())
                        ? 'bg-gray-800 text-gray-500 cursor-not-allowed'
                        : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-900/30'
                    }
                `}
            >
                {isLoading ? (
                    <>
                        <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Gerando Imagem...
                    </>
                ) : (
                    <>
                        <span>Gerar Imagem</span>
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                        </svg>
                    </>
                )}
            </button>

            {error && (
                <div className="p-3 bg-red-900/30 border border-red-800 text-red-200 rounded-lg text-sm animate-fade-in">
                    {error}
                </div>
            )}
            
            <div className="bg-gray-900/50 rounded-3xl border border-gray-800 flex flex-col p-4 sm:p-6 relative aspect-square w-full">
                {isLoading ? (
                    <div className="flex-grow flex flex-col items-center justify-center w-full h-full relative">
                        <div className="relative z-10 flex flex-col items-center justify-center p-8 bg-black/40 backdrop-blur-sm rounded-2xl border border-white/10">
                            <div className="animate-spin mb-4">
                                <svg className="h-10 w-10 text-indigo-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                            </div>
                            <span className="text-xl font-bold text-white tracking-widest">GERANDO...</span>
                            <span className="text-indigo-300 text-sm mt-2">Criando sua imagem</span>
                        </div>
                    </div>
                ) : resultImage ? (
                    <div className="w-full h-full flex flex-col animate-fade-in">
                         <div className="flex justify-between items-center mb-4 flex-shrink-0">
                            <h3 className="text-lg sm:text-xl font-semibold text-white">
                                ✨ Imagem Gerada
                            </h3>
                            <a
                                href={resultImage}
                                download="imagem_gerada_ia.png"
                                className="flex-shrink-0 flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-sm font-medium transition-colors text-white shadow-lg shadow-indigo-900/20"
                                title="Baixar a imagem gerada"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                                    <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
                                </svg>
                                <span className="hidden sm:inline">Baixar</span>
                            </a>
                        </div>
                        <div className="flex-grow w-full h-full min-h-0 flex items-center justify-center">
                            <img src={resultImage} alt="Imagem gerada pela IA" className="max-w-full max-h-full object-contain rounded-xl shadow-2xl border border-white/5" />
                        </div>
                    </div>
                ) : (
                    <div className="flex-grow flex flex-col items-center justify-center text-center text-gray-500 space-y-4">
                        <div className="inline-block p-6 bg-gray-900 rounded-full mb-4">
                           <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 text-gray-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                           </svg>
                        </div>
                        <p className="text-xl font-medium">Sua imagem aparecerá aqui</p>
                        <p className="text-sm max-w-md mx-auto">Descreva o que você quer ver e clique em "Gerar Imagem".</p>
                    </div>
                )}
            </div>
        </div>
    );
};