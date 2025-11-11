import React from 'react';
import { Complaint } from '../types';

interface SentComplaintsModalProps {
    isOpen: boolean;
    onClose: () => void;
    complaints: Complaint[];
}

export const SentComplaintsModal: React.FC<SentComplaintsModalProps> = ({ isOpen, onClose, complaints }) => {
    if (!isOpen) return null;

    const recentComplaints = complaints.slice(-10).reverse();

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
                    <h2 className="text-xl font-bold text-sky-400 flex items-center gap-2">
                        📋 Denúncias Enviadas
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
                    {recentComplaints.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-16 text-center text-gray-500 space-y-3">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                            <p className="text-lg font-medium">Nenhuma denúncia enviada ainda</p>
                            <p className="text-sm">Os registros aparecerão aqui após o envio.</p>
                        </div>
                    ) : (
                        <ul className="space-y-4">
                            {recentComplaints.map((complaint, index) => {
                                const complaintNumber = complaints.length - index;
                                return (
                                <li key={complaint.id} className="bg-gray-950/50 border border-gray-800 rounded-xl p-4 animate-fade-in transition-colors hover:border-gray-700">
                                    <div className="flex justify-between items-start gap-4">
                                        <div className="flex-grow grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm items-baseline">
                                            <strong className="font-semibold text-gray-400 text-right">Órgão:</strong>
                                            <span className="text-gray-200">{complaint.orgao}</span>
                                            
                                            <strong className="font-semibold text-gray-400 text-right">Data/Hora:</strong>
                                            <span className="text-gray-200">{new Date(complaint.dataDenuncia).toLocaleDateString('pt-BR', { timeZone: 'UTC' })} às {complaint.horaDenuncia}</span>
                                            
                                            <strong className="font-semibold text-gray-400 text-right">Endereço:</strong>
                                            <span className="text-gray-200">{complaint.address}</span>
                                            
                                            <strong className="font-semibold text-gray-400 text-right">Conclusão:</strong>
                                            <span className="text-indigo-300">{complaint.conclusaoStatus}</span>
                                        </div>
                                        <div className="flex-shrink-0 text-xl font-bold text-gray-700">
                                            #{complaintNumber}
                                        </div>
                                    </div>
                                </li>
                            )})}
                        </ul>
                    )}
                </div>
            </div>
        </div>
    );
};