import React from 'react';
import { Complaint } from '../types';

interface ScheduledComplaintsModalProps {
    isOpen: boolean;
    onClose: () => void;
    complaints: Complaint[];
    onCancelSchedule: (id: string) => void;
}

export const ScheduledComplaintsModal: React.FC<ScheduledComplaintsModalProps> = ({ isOpen, onClose, complaints, onCancelSchedule }) => {
    if (!isOpen) return null;

    const sortedComplaints = [...complaints].sort((a, b) => 
        new Date(a.scheduledFor!).getTime() - new Date(b.scheduledFor!).getTime()
    );

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 animate-fade-in">
            {/* Backdrop */}
            <div 
                className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                onClick={onClose}
            ></div>

            {/* Modal Container */}
            <div className="relative bg-gray-900 border border-gray-800 rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
                
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-gray-800 bg-gray-950/50">
                    <h2 className="text-xl font-bold text-yellow-400 flex items-center gap-2">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        Denúncias Agendadas
                    </h2>
                    <button 
                        onClick={onClose}
                        className="text-gray-500 hover:text-gray-300 p-2 hover:bg-gray-800 rounded-full transition-colors"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Body */}
                <div className="p-6 overflow-y-auto custom-scrollbar">
                    {sortedComplaints.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-16 text-center text-gray-500 space-y-3">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                            <p className="text-lg font-medium">Nenhuma denúncia agendada</p>
                            <p className="text-sm">Os seus agendamentos aparecerão aqui.</p>
                        </div>
                    ) : (
                        <ul className="space-y-4">
                            {sortedComplaints.map((complaint) => (
                                <li key={complaint.id} className="bg-gray-950/50 border border-gray-800 rounded-xl p-4 animate-fade-in">
                                    <div className="flex flex-col sm:flex-row justify-between sm:items-start gap-4">
                                        <div className="flex-grow grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm items-baseline">
                                            <strong className="font-semibold text-gray-400 text-right">Agendado:</strong> 
                                            <span className="text-yellow-300 font-semibold">
                                                {complaint.scheduledFor ? new Date(complaint.scheduledFor).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : 'N/A'}
                                            </span>
                                            
                                            <strong className="font-semibold text-gray-400 text-right">Órgão:</strong> 
                                            <span className="text-gray-200">{complaint.orgao}</span>
                                            
                                            <strong className="font-semibold text-gray-400 text-right">Endereço:</strong> 
                                            <span className="text-gray-200">{complaint.address}</span>
                                        </div>
                                        <button 
                                            onClick={() => onCancelSchedule(complaint.id)}
                                            className="flex-shrink-0 mt-2 sm:mt-0 w-full sm:w-auto px-3 py-1.5 bg-red-800/50 hover:bg-red-700/70 text-red-300 text-xs font-semibold rounded-full transition-colors"
                                            title="Cancelar agendamento"
                                        >
                                            Cancelar
                                        </button>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>
        </div>
    );
};