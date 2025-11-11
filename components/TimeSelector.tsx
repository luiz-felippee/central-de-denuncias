

import React from 'react';
import { TimeOfDay } from '../types';

interface TimeSelectorProps {
    selectedTime: TimeOfDay | null;
    onSelectTime: (time: TimeOfDay) => void;
    disabled?: boolean;
}

const TIME_OPTIONS = [
    { value: TimeOfDay.MORNING, label: 'Manhã', icon: '🌅', color: 'from-orange-300 to-sky-300', description: 'Simula a luz clara e suave do início da manhã.' },
    { value: TimeOfDay.NOON, label: 'Meio-dia', icon: '☀️', color: 'from-yellow-200 to-sky-400', description: 'Aplica iluminação forte e direta, com sombras curtas, típico do sol a pino.' },
    { value: TimeOfDay.AFTERNOON, label: 'Fim de Tarde', icon: '🌤️', color: 'from-yellow-400 to-orange-300', description: 'Cria uma atmosfera com luz mais quente e sombras alongadas.' },
    { value: TimeOfDay.SUNSET, label: 'Pôr do Sol', icon: '🌇', color: 'from-orange-500 to-purple-600', description: 'Gera cores vibrantes e alaranjadas no céu, com longas sombras.' },
    { value: TimeOfDay.TWILIGHT, label: 'Crepúsculo', icon: '🌆', color: 'from-indigo-500 to-purple-800', description: 'Simula o período de baixa luminosidade logo após o pôr do sol, com tons azulados.' },
    { value: TimeOfDay.NIGHT, label: 'Noite', icon: '🌃', color: 'from-blue-900 to-gray-900', description: 'Transforma a cena em um ambiente noturno, adicionando luzes artificiais se necessário.' },
    { value: TimeOfDay.RAINY, label: 'Chuvoso', icon: '🌧️', color: 'from-blue-600 to-gray-700', description: 'Cria uma atmosfera de dia chuvoso, com iluminação difusa e reflexos úmidos.' },
    { value: TimeOfDay.CUSTOM, label: 'Personalizado', icon: '✨', color: 'from-pink-500 to-indigo-500', description: 'Permite que você descreva qualquer condição de tempo ou iluminação desejada.' },
];

export const TimeSelector: React.FC<TimeSelectorProps> = ({ selectedTime, onSelectTime, disabled = false }) => {
    return (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {TIME_OPTIONS.map((option) => (
                <button
                    key={option.value}
                    onClick={() => onSelectTime(option.value)}
                    disabled={disabled}
                    title={option.description}
                    className={`
                        relative overflow-hidden p-4 rounded-xl border-2 transition-all duration-200 flex flex-col items-center justify-center gap-2
                        ${disabled ? 'opacity-50 cursor-not-allowed' : 'hover:scale-[1.02] active:scale-[0.98] cursor-pointer'}
                        ${selectedTime === option.value
                            ? 'border-white bg-gray-800 shadow-[0_0_15px_rgba(255,255,255,0.3)]'
                            : 'border-gray-700 bg-gray-900 hover:border-gray-500'
                        }
                    `}
                >
                    {/* Background gradient representing the time */}
                    <div className={`absolute inset-0 opacity-20 bg-gradient-to-br ${option.color} pointer-events-none`} />
                    
                    <span className="text-3xl relative z-10 drop-shadow-md">{option.icon}</span>
                    <span className="font-medium text-sm relative z-10">{option.label}</span>
                </button>
            ))}
        </div>
    );
};