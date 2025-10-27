import React, { useEffect, useState, useRef, useMemo } from 'react';
import { useTicketStore } from '../store';
import { ErrorType } from '../types';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, Label, Select, Textarea } from './ui';

export const TicketForm: React.FC<{ errorTypes: ErrorType[], onSubmit: () => void }> = ({ errorTypes, onSubmit }) => {
    const { addTicket } = useTicketStore();
    const [uid, setUid] = useState('');
    const [errorTypeId, setErrorTypeId] = useState('');
    const [description, setDescription] = useState('');
    const [comment, setComment] = useState('');
    const [subject, setSubject] = useState('');
    const [attachment, setAttachment] = useState<File | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitStatus, setSubmitStatus] = useState<{status: 'idle' | 'success' | 'error', message: string}>({status: 'idle', message: ''});


    const isEmailErrorType = useMemo(() => {
        const emailErrorType = errorTypes.find(et => et.name === 'Email');
        return emailErrorType && errorTypeId === emailErrorType.id;
    }, [errorTypes, errorTypeId]);

    useEffect(() => {
        if (errorTypes.length > 0 && !errorTypeId) {
            setErrorTypeId(errorTypes[0].id);
        }
    }, [errorTypes, errorTypeId]);

    useEffect(() => {
        if (!isEmailErrorType) {
            setSubject('');
        }
    }, [isEmailErrorType]);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setAttachment(e.target.files[0]);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!uid || !errorTypeId || !description || (isEmailErrorType && !subject)) return;
        
        setIsSubmitting(true);
        setSubmitStatus({ status: 'idle', message: '' });

        try {
            const attachmentData = attachment ? {
                name: attachment.name,
                type: attachment.type,
                size: attachment.size
            } : undefined;

            await addTicket({ 
                uid, 
                errorTypeId, 
                description, 
                comment, 
                subject: isEmailErrorType ? subject : undefined, 
                attachment: attachmentData 
            });

            setUid('');
            setErrorTypeId(errorTypes[0]?.id || '');
            setDescription('');
            setComment('');
            setSubject('');
            setAttachment(null);
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
            setSubmitStatus({ status: 'success', message: 'Ticket submitted successfully!' });
            setTimeout(() => setSubmitStatus({ status: 'idle', message: '' }), 5000);
            onSubmit();
        } catch (error) {
            const message = error instanceof Error ? error.message : 'An unexpected error occurred. Please try again.';
            setSubmitStatus({ status: 'error', message });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>Create New Ticket</CardTitle>
                <CardDescription>Fill out the form to report an issue.</CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <Label htmlFor="uid">UID</Label>
                            <Input id="uid" value={uid} onChange={e => setUid(e.target.value)} placeholder="e.g., UID12345" required />
                        </div>
                        <div>
                            <Label htmlFor="errorType">Error Type</Label>
                            <Select id="errorType" value={errorTypeId} onChange={e => setErrorTypeId(e.target.value)} required>
                                {errorTypes.map(et => <option key={et.id} value={et.id}>{et.name}</option>)}
                            </Select>
                        </div>
                    </div>

                    {isEmailErrorType && (
                        <div>
                            <Label htmlFor="subject">Subject</Label>
                            <Input id="subject" value={subject} onChange={e => setSubject(e.target.value)} placeholder="Enter email subject" required />
                        </div>
                    )}
                    <div>
                        <Label htmlFor="description">Description</Label>
                        <Textarea id="description" value={description} onChange={e => setDescription(e.target.value)} placeholder="Describe the issue in detail..." required />
                    </div>
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <Label htmlFor="comment">Comment (Optional)</Label>
                            <Input id="comment" value={comment} onChange={e => setComment(e.target.value)} placeholder="Any additional comments?" />
                        </div>
                        <div>
                            <Label htmlFor="attachment">Attachment (Optional)</Label>
                            <Input id="attachment" type="file" ref={fileInputRef} onChange={handleFileChange} className="pt-2" />
                            {attachment && (
                                <p className="text-xs text-slate-500 mt-1">Selected: {attachment.name} ({(attachment.size / 1024).toFixed(2)} KB)</p>
                            )}
                        </div>
                    </div>
                    <div>
                        <Button type="submit" className="w-full" disabled={isSubmitting}>
                            {isSubmitting ? 'Submitting...' : 'Submit Ticket'}
                        </Button>
                        {submitStatus.status !== 'idle' && (
                            <p className={`text-sm text-center mt-2 ${submitStatus.status === 'success' ? 'text-green-600' : 'text-red-600'}`}>
                                {submitStatus.message}
                            </p>
                        )}
                    </div>
                </form>
            </CardContent>
        </Card>
    );
};
