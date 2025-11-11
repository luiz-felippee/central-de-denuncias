

import React, { useState, useEffect } from 'react';
import { Complaint } from '../types';

interface ComplaintModalProps {
    isOpen: boolean;
    onClose: () => void;
    // Fix: Update prop types to align with App.tsx handlers. The modal doesn't have access to userId.
    onComplaintSubmit: (data: Omit<Complaint, 'id' | 'userId' | 'scheduledFor'>) => void;
    onComplaintSchedule: (data: Omit<Complaint, 'id' | 'userId'>) => void;
}

// Helper to get current time in HH:mm format
const getCurrentTime = () => new Date().toTimeString().slice(0, 5);

const MAX_PHOTOS = 10;
const MAX_VIDEO_DURATION_SECONDS = 30;

export const ComplaintModal: React.FC<ComplaintModalProps> = ({ isOpen, onClose, onComplaintSubmit, onComplaintSchedule }) => {
    const [servidor, setServidor] = useState('');
    const [protocolo, setProtocolo] = useState('');
    const [orgao, setOrgao] = useState('');
    const [dataDenuncia, setDataDenuncia] = useState(() => new Date().toISOString().split('T')[0]);
    const [horaDenuncia, setHoraDenuncia] = useState(getCurrentTime);
    const [urgency, setUrgency] = useState('Media');
    const [conclusaoStatus, setConclusaoStatus] = useState('');
    const [address, setAddress] = useState('');
    const [description, setDescription] = useState('');
    const [conclusao, setConclusao] = useState('');
    
    // State for file management
    const [photos, setPhotos] = useState<File[]>([]);
    const [video, setVideo] = useState<File | null>(null);
    const [fileError, setFileError] = useState<string | null>(null);
    
    // Scheduling State
    const [isScheduling, setIsScheduling] = useState(false);
    const [scheduleDate, setScheduleDate] = useState('');
    const [scheduleTime, setScheduleTime] = useState('');
    const [scheduleError, setScheduleError] = useState('');

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitSuccess, setSubmitSuccess] = useState(false);

    const orgaoOptions = [
        'DEPOMA', 'MP', 'ALEPE', 'OUVIDORIA', 
        'SOS ANIMAL', 'CENTRAL SEDA / TELEFONIA', 
        'CONSULTA/VACINAÇÃO', 'OUTROS'
    ];
    
    const conclusaoOptions = [
        'SEM MAUS-TRATOS',
        'COM MAUS-TRATOS',
        'ENDEREÇO NÃO LOCALIZADO',
        'CARTA DE CONVOCAÇÃO',
        'FISCALIZAÇÃO PREJUDICADA (Local perigoso, prédio sem acesso, fora do município do Recife, endereço não condizente com a denúncia, tutor e animal não residem mais no local.)',
        'INCONCLUSÍVEL / RETORNAR PARA AVERIGUAÇÃO'
    ];

    if (!isOpen) return null;

    const clearFormFields = () => {
        setServidor('');
        setProtocolo('');
        setOrgao('');
        setDataDenuncia(new Date().toISOString().split('T')[0]);
        setHoraDenuncia(getCurrentTime());
        setUrgency('Media');
        setConclusaoStatus('');
        setAddress('');
        setDescription('');
        setConclusao('');
        setPhotos([]);
        setVideo(null);
        setFileError(null);
        setIsScheduling(false);
        setScheduleDate('');
        setScheduleTime('');
        setScheduleError('');
    };

    const resetFormAndClose = () => {
        setSubmitSuccess(false);
        clearFormFields();
        onClose();
    };


    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFileError(null);
        if (!e.target.files) return;

        const selectedFiles = Array.from(e.target.files);
        const currentTotalFiles = photos.length + (video ? 1 : 0);

        if (currentTotalFiles + selectedFiles.length > MAX_PHOTOS + 1) {
            setFileError(`O total de arquivos não pode exceder ${MAX_PHOTOS} fotos e 1 vídeo.`);
            return;
        }

        for (const file of selectedFiles) {
            if (file.type.startsWith('image/')) {
                setPhotos(prevPhotos => {
                    if (prevPhotos.length < MAX_PHOTOS) {
                        return [...prevPhotos, file];
                    } else {
                        setFileError(`Limite de ${MAX_PHOTOS} fotos atingido.`);
                        return prevPhotos;
                    }
                });
            } else if (file.type.startsWith('video/')) {
                if (!video) {
                    const videoElement = document.createElement('video');
                    videoElement.preload = 'metadata';
                    videoElement.onloadedmetadata = () => {
                        window.URL.revokeObjectURL(videoElement.src);
                        if (videoElement.duration > MAX_VIDEO_DURATION_SECONDS) {
                            setFileError(`O vídeo não pode exceder ${MAX_VIDEO_DURATION_SECONDS} segundos.`);
                        } else {
                            setVideo(file);
                        }
                    };
                    videoElement.src = URL.createObjectURL(file);
                } else {
                    setFileError('Apenas 1 vídeo é permitido.');
                }
            }
        }
         // Reset input to allow selecting the same file again
        e.target.value = '';
    };
    
    const removePhoto = (indexToRemove: number) => {
        setPhotos(photos.filter((_, index) => index !== indexToRemove));
    };

    const removeVideo = () => {
        setVideo(null);
    };


    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!servidor || !orgao || !address || !description || !conclusaoStatus) {
            alert("Por favor, preencha todos os campos obrigatórios (*).");
            return;
        }

        if (isScheduling) {
            if (!scheduleDate || !scheduleTime) {
                setScheduleError('Por favor, defina a data e hora do agendamento.');
                return;
            }
            const scheduledDateTime = new Date(`${scheduleDate}T${scheduleTime}`);
            if (scheduledDateTime <= new Date()) {
                setScheduleError('A data e hora do agendamento devem ser no futuro.');
                return;
            }
            setScheduleError('');
        }

        setIsSubmitting(true);
        
        const newComplaintData = {
            servidor,
            protocolo,
            orgao,
            dataDenuncia,
            horaDenuncia,
            urgency,
            address,
            description,
            conclusao,
            conclusaoStatus,
        };

        if (isScheduling) {
            const scheduledDateTime = new Date(`${scheduleDate}T${scheduleTime}`);
            onComplaintSchedule({
                ...newComplaintData,
                scheduledFor: scheduledDateTime.toISOString(),
            });
        } else {
            onComplaintSubmit(newComplaintData);
        }


        setTimeout(() => {
            setIsSubmitting(false);
            setSubmitSuccess(true);
            setTimeout(resetFormAndClose, 2000);
        }, 1500);
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 animate-fade-in">
            {/* Backdrop */}
            <div 
                className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
                onClick={onClose}
            ></div>

            {/* Modal Container */}
            <div className="relative bg-gray-900 border border-gray-800 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
                
                {/* Header */}
                <div className="flex items-center justify-between p-4 sm:p-6 border-b border-gray-800 bg-gray-950/50">
                    <h2 className="text-xl font-bold text-red-400 flex items-center gap-2">
                        🚨 Enviar Denúncia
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
                <div className="p-4 sm:p-6 overflow-y-auto custom-scrollbar">
                    {submitSuccess ? (
                        <div className="flex flex-col items-center justify-center py-12 text-center space-y-4 animate-fade-in">
                            <div className="h-16 w-16 bg-green-900/30 text-green-400 rounded-full flex items-center justify-center mb-2">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                </svg>
                            </div>
                            <h3 className="text-xl font-semibold text-green-400">
                                {isScheduling ? 'Denúncia Agendada!' : 'Denúncia Registrada!'}
                            </h3>
                            <p className="text-gray-400">
                                {isScheduling ? 'Sua denúncia foi agendada e será enviada automaticamente.' : 'Ocorrência enviada para análise com sucesso.'}
                            </p>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} className="space-y-5">
                            {/* Servidor Radio Selection */}
                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-3">
                                    Servidor Responsável <span className="text-red-400">*</span>
                                </label>
                                <div className="space-y-2">
                                    {['Ana', 'Luiz Felipe', 'Marília'].map((name) => (
                                        <label 
                                            key={name} 
                                            className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all
                                                ${servidor === name 
                                                    ? 'bg-indigo-900/20 border-indigo-500/50' 
                                                    : 'bg-gray-950/50 border-gray-800 hover:bg-gray-900'
                                                }`}
                                        >
                                            <div className={`w-5 h-5 rounded-full border flex items-center justify-center flex-shrink-0 transition-colors
                                                ${servidor === name ? 'border-indigo-500' : 'border-gray-600'}`}>
                                                {servidor === name && <div className="w-3 h-3 rounded-full bg-indigo-500" />}
                                            </div>
                                            <input
                                                type="radio"
                                                name="servidor"
                                                value={name}
                                                checked={servidor === name}
                                                onChange={(e) => setServidor(e.target.value)}
                                                className="hidden"
                                                required
                                            />
                                            <span className={`font-medium ${servidor === name ? 'text-white' : 'text-gray-300'}`}>
                                                {name}
                                            </span>
                                        </label>
                                    ))}
                                </div>
                            </div>

                            {/* Protocolo (Text input for multiple values) */}
                            <div>
                                <label htmlFor="complaint-protocolo" className="block text-sm font-medium text-gray-300 mb-2">
                                    NÚMERO DO OFÍCIO/PROTOCOLO
                                </label>
                                <input
                                    id="complaint-protocolo"
                                    type="text"
                                    value={protocolo}
                                    onChange={(e) => setProtocolo(e.target.value)}
                                    placeholder="Ex: 12345, 67890..."
                                    className="w-full px-4 py-3 bg-gray-950 border border-gray-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none text-white placeholder-gray-600"
                                />
                            </div>

                            {/* Orgão de Origem */}
                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-3">
                                    ORGÃO DE ORIGEM DA DENÚNCIA <span className="text-red-400">*</span>
                                </label>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    {orgaoOptions.map((opt) => (
                                        <label 
                                            key={opt} 
                                            className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all
                                                ${orgao === opt 
                                                    ? 'bg-indigo-900/20 border-indigo-500/50' 
                                                    : 'bg-gray-950/50 border-gray-800 hover:bg-gray-900'
                                                }`}
                                        >
                                            <div className={`w-4 h-4 rounded-full border flex items-center justify-center flex-shrink-0 transition-colors
                                                ${orgao === opt ? 'border-indigo-500' : 'border-gray-600'}`}>
                                                {orgao === opt && <div className="w-2 h-2 rounded-full bg-indigo-500" />}
                                            </div>
                                            <input
                                                type="radio"
                                                name="orgao"
                                                value={opt}
                                                checked={orgao === opt}
                                                onChange={(e) => setOrgao(e.target.value)}
                                                className="hidden"
                                                required
                                            />
                                            <span className={`font-medium text-xs sm:text-sm ${orgao === opt ? 'text-white' : 'text-gray-300'}`}>
                                                {opt}
                                            </span>
                                        </label>
                                    ))}
                                </div>
                            </div>

                            {/* Data e Hora da Denúncia */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label htmlFor="complaint-date" className="block text-sm font-medium text-gray-300 mb-2 flex items-center gap-2">
                                        DATA <span className="text-base" title="Abrir calendário">📅</span>
                                    </label>
                                    <input
                                        id="complaint-date"
                                        type="date"
                                        value={dataDenuncia}
                                        onChange={(e) => setDataDenuncia(e.target.value)}
                                        className="w-full px-4 py-3 bg-gray-950 border border-gray-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none text-white placeholder-gray-600 [color-scheme:dark]"
                                    />
                                </div>
                                <div>
                                    <label htmlFor="complaint-time" className="block text-sm font-medium text-gray-300 mb-2 flex items-center gap-2">
                                        HORA <span className="text-base" title="Selecionar hora">⏰</span>
                                    </label>
                                    <input
                                        id="complaint-time"
                                        type="time"
                                        value={horaDenuncia}
                                        onChange={(e) => setHoraDenuncia(e.target.value)}
                                        className="w-full px-4 py-3 bg-gray-950 border border-gray-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none text-white placeholder-gray-600 [color-scheme:dark]"
                                    />
                                </div>
                            </div>

                            {/* Address */}
                            <div>
                                <label htmlFor="complaint-address" className="block text-sm font-medium text-gray-300 mb-2">
                                    Endereço / Localização <span className="text-red-400">*</span>
                                </label>
                                <input
                                    id="complaint-address"
                                    type="text"
                                    value={address}
                                    onChange={(e) => setAddress(e.target.value)}
                                    required
                                    placeholder="Rua, número, bairro, ponto de referência..."
                                    className="w-full px-4 py-3 bg-gray-950 border border-gray-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none text-white placeholder-gray-600"
                                />
                            </div>

                            {/* Description */}
                            <div>
                                <label htmlFor="complaint-desc" className="block text-sm font-medium text-gray-300 mb-2">
                                    Relato Detalhado <span className="text-red-400">*</span>
                                </label>
                                <textarea
                                    id="complaint-desc"
                                    rows={4}
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    required
                                    placeholder="Descreva a situação com o máximo de detalhes possível..."
                                    className="w-full px-4 py-3 bg-gray-950 border border-gray-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none text-white placeholder-gray-600 resize-none"
                                ></textarea>
                            </div>

                            {/* Conclusão */}
                            <div>
                                <label htmlFor="complaint-conclusion" className="block text-sm font-medium text-gray-300 mb-2">
                                    Conclusão
                                </label>
                                <textarea
                                    id="complaint-conclusion"
                                    rows={3}
                                    value={conclusao}
                                    onChange={(e) => setConclusao(e.target.value)}
                                    placeholder="Descreva a conclusão ou o desfecho da ocorrência..."
                                    className="w-full px-4 py-3 bg-gray-950 border border-gray-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none text-white placeholder-gray-600 resize-none"
                                ></textarea>
                            </div>

                            {/* Urgency */}
                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-2">
                                    Nível de Urgência <span className="text-red-400">*</span>
                                </label>
                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                                    {['Baixa 🟢', 'Média 🟡', 'Alta 🔴'].map((opt) => {
                                        const val = opt.split(' ')[0];
                                        return (
                                            <button
                                                key={val}
                                                type="button"
                                                onClick={() => setUrgency(val)}
                                                className={`py-2 px-3 rounded-lg border text-sm font-medium transition-all
                                                    ${urgency === val 
                                                        ? 'bg-gray-700 border-gray-500 text-white' 
                                                        : 'bg-gray-950 border-gray-800 text-gray-400 hover:bg-gray-900'
                                                    }`}
                                            >
                                                {opt}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Conclusão Radio Group */}
                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-3">
                                    Conclusão <span className="text-red-400">*</span>
                                </label>
                                <div className="space-y-2">
                                    {conclusaoOptions.map((opt) => (
                                        <label 
                                            key={opt} 
                                            className={`flex items-start sm:items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all
                                                ${conclusaoStatus === opt 
                                                    ? 'bg-indigo-900/20 border-indigo-500/50' 
                                                    : 'bg-gray-950/50 border-gray-800 hover:bg-gray-900'
                                                }`}
                                        >
                                            <div className={`mt-1 sm:mt-0 w-5 h-5 rounded-full border flex items-center justify-center flex-shrink-0 transition-colors
                                                ${conclusaoStatus === opt ? 'border-indigo-500' : 'border-gray-600'}`}>
                                                {conclusaoStatus === opt && <div className="w-3 h-3 rounded-full bg-indigo-500" />}
                                            </div>
                                            <input
                                                type="radio"
                                                name="conclusaoStatus"
                                                value={opt}
                                                checked={conclusaoStatus === opt}
                                                onChange={(e) => setConclusaoStatus(e.target.value)}
                                                className="hidden"
                                                required
                                            />
                                            <span className={`font-medium text-sm ${conclusaoStatus === opt ? 'text-white' : 'text-gray-300'}`}>
                                                {opt}
                                            </span>
                                        </label>
                                    ))}
                                </div>
                            </div>

                            {/* Inspection Files Upload */}
                            <div>
                                <label className="block text-sm font-medium text-gray-300">
                                    Imagens da Fiscalização 📸📹
                                </label>
                                
                                <div className="flex justify-between items-center text-xs mt-2 text-gray-400">
                                    <div className="flex gap-4 font-medium">
                                        <span className={photos.length >= MAX_PHOTOS ? 'text-red-400' : 'text-gray-400'}>Fotos: {photos.length}/{MAX_PHOTOS}</span>
                                        <span className={video ? 'text-red-400' : 'text-gray-400'}>Vídeo: {video ? 1 : 0}/1</span>
                                    </div>
                                    {fileError && <p className="text-red-400 font-semibold">{fileError}</p>}
                                </div>
                                
                                {(photos.length > 0 || video) && (
                                    <div className="mt-2 grid grid-cols-3 sm:grid-cols-4 gap-2 border-t border-gray-800 pt-3">
                                        {photos.map((photo, index) => (
                                            <div key={index} className="relative group aspect-square rounded-lg overflow-hidden border border-gray-700">
                                                <img src={URL.createObjectURL(photo)} alt={`Preview ${index}`} className="w-full h-full object-cover"/>
                                                <button type="button" onClick={() => removePhoto(index)} className="absolute top-1 right-1 bg-black/60 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" /></svg>
                                                </button>
                                            </div>
                                        ))}
                                        {video && (
                                            <div className="relative group aspect-square rounded-lg overflow-hidden border border-gray-700">
                                                <video src={URL.createObjectURL(video)} className="w-full h-full object-cover" />
                                                <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-white/80" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" /></svg>
                                                </div>
                                                <button type="button" onClick={removeVideo} className="absolute top-1 right-1 bg-black/60 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" /></svg>
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                )}
                                
                                <div className="mt-3 flex justify-center rounded-lg border border-dashed border-gray-600 px-6 py-8 bg-gray-950/50 hover:border-indigo-500 transition-colors">
                                    <div className="text-center">
                                        <svg className="mx-auto h-10 w-10 text-gray-500" stroke="currentColor" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
                                        </svg>
                                        <div className="mt-4 flex text-sm leading-6 text-gray-400">
                                            <label htmlFor="complaint-files" className="relative cursor-pointer rounded-md font-semibold text-indigo-400 focus-within:outline-none focus-within:ring-2 focus-within:ring-indigo-600 focus-within:ring-offset-2 focus-within:ring-offset-gray-900 hover:text-indigo-300">
                                                <span>Envie os arquivos</span>
                                                <input id="complaint-files" name="complaint-files" type="file" className="sr-only" multiple accept="image/*,video/*" onChange={handleFileChange} />
                                            </label>
                                            <p className="pl-1">ou arraste e solte</p>
                                        </div>
                                        <p className="text-xs leading-5 text-gray-500">PNG, JPG, MP4, etc.</p>
                                    </div>
                                </div>
                            </div>
                            
                            {/* Scheduling Section */}
                             <div>
                                <label className="flex items-center gap-3 cursor-pointer p-2 -ml-2">
                                    <input 
                                        type="checkbox"
                                        checked={isScheduling}
                                        onChange={(e) => {
                                            setIsScheduling(e.target.checked);
                                            if (!e.target.checked) setScheduleError('');
                                        }}
                                        className="w-5 h-5 rounded text-indigo-500 bg-gray-800 border-gray-600 focus:ring-indigo-600 focus:ring-offset-gray-900"
                                    />
                                    <span className="font-medium text-gray-300">Agendar Envio</span>
                                </label>
                                {isScheduling && (
                                    <div className="mt-3 p-4 bg-gray-950/50 rounded-xl border border-gray-800 animate-fade-in">
                                        <p className="text-sm text-gray-400 mb-3">A denúncia será enviada automaticamente na data e hora especificadas.</p>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <div>
                                                <label htmlFor="schedule-date" className="block text-sm font-medium text-gray-300 mb-2">
                                                    Data do Agendamento
                                                </label>
                                                <input
                                                    id="schedule-date"
                                                    type="date"
                                                    value={scheduleDate}
                                                    onChange={(e) => setScheduleDate(e.target.value)}
                                                    className="w-full px-4 py-3 bg-gray-950 border border-gray-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none text-white [color-scheme:dark]"
                                                    min={new Date().toISOString().split('T')[0]}
                                                />
                                            </div>
                                            <div>
                                                <label htmlFor="schedule-time" className="block text-sm font-medium text-gray-300 mb-2">
                                                    Hora do Agendamento
                                                </label>
                                                <input
                                                    id="schedule-time"
                                                    type="time"
                                                    value={scheduleTime}
                                                    onChange={(e) => setScheduleTime(e.target.value)}
                                                    className="w-full px-4 py-3 bg-gray-950 border border-gray-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none text-white [color-scheme:dark]"
                                                />
                                            </div>
                                        </div>
                                        {scheduleError && <p className="mt-2 text-sm text-red-400">{scheduleError}</p>}
                                    </div>
                                )}
                            </div>

                            {/* Actions */}
                            <div className="pt-4 flex gap-3">
                                <button
                                    type="button"
                                    onClick={clearFormFields}
                                    className="flex-1 py-3 px-4 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-xl font-medium transition-colors"
                                    disabled={isSubmitting}
                                >
                                    Limpar Formulário
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="flex-[2] py-3 px-4 bg-red-600 hover:bg-red-500 text-white rounded-xl font-bold transition-colors flex items-center justify-center gap-2 shadow-lg shadow-red-900/20 disabled:opacity-70 disabled:cursor-not-allowed"
                                >
                                    {isSubmitting ? (
                                        <> 
                                            <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                            </svg>
                                            Processando...
                                        </>
                                    ) : (
                                        isScheduling ? 'Agendar Denúncia' : 'Enviar Denúncia'
                                    )}
                                </button>
                            </div>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
};