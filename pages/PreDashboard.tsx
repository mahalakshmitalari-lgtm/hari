import React, { useEffect, useState, useMemo } from 'react';
import { useTicketStore, useSessionStore, useAdminStore } from '../store';
import { Ticket, TicketStatus, ErrorType } from '../types';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Label, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, Textarea, Badge } from '../components/ui';
import { ICONS } from '../constants';
import { convertToCSV, downloadCSV, downloadMockAttachment } from '../utils';
import { TicketForm } from '../components/TicketForm';

const StatCard: React.FC<{ title: string, value: string | number, description: string }> = ({ title, value, description }) => (
    <Card>
        <CardHeader>
            <CardDescription>{title}</CardDescription>
            <CardTitle>{value}</CardTitle>
        </CardHeader>
        <CardContent>
            <p className="text-xs text-slate-500">{description}</p>
        </CardContent>
    </Card>
);

const StatusBadge: React.FC<{ status: TicketStatus }> = ({ status }) => {
    const variant = {
        [TicketStatus.COMPLETED]: 'success',
        [TicketStatus.IN_PROGRESS]: 'warning',
        [TicketStatus.ESCALATED]: 'danger',
        [TicketStatus.CLOSED]: 'default',
    }[status] as 'success' | 'warning' | 'danger' | 'default';
    return <Badge variant={variant}>{status}</Badge>;
};

const FeedbackForm: React.FC = () => {
    const { addFeedback } = useTicketStore();
    const [feedback, setFeedback] = useState('');
    const [submitted, setSubmitted] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!feedback.trim()) return;
        await addFeedback({ feedback });
        setFeedback('');
        setSubmitted(true);
        setTimeout(() => setSubmitted(false), 3000);
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>Submit Feedback</CardTitle>
                <CardDescription>Have suggestions or issues? Let us know.</CardDescription>
            </CardHeader>
            <CardContent>
                {submitted ? (
                    <div className="flex items-center justify-center h-full p-4 bg-green-50 rounded-lg">
                        <p className="text-green-700 font-medium">Thank you for your feedback!</p>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <Label htmlFor="feedback">Your Feedback</Label>
                            <Textarea id="feedback" value={feedback} onChange={e => setFeedback(e.target.value)} placeholder="Tell us what you think..." required />
                        </div>
                        <Button type="submit" className="w-full">Submit Feedback</Button>
                    </form>
                )}
            </CardContent>
        </Card>
    );
};

const TicketTable: React.FC<{ tickets: Ticket[], errorTypes: ErrorType[] }> = ({ tickets, errorTypes }) => {
    const getErrorTypeName = (id: string) => errorTypes.find(et => et.id === id)?.name || 'Unknown';
    const [copiedUid, setCopiedUid] = useState<string | null>(null);

    const handleCopyUid = (uid: string) => {
        navigator.clipboard.writeText(uid);
        setCopiedUid(uid);
        setTimeout(() => setCopiedUid(null), 2000);
    };

    const handleDownload = () => {
        const headers = [
            { key: 'id', label: 'Ticket ID' },
            { key: 'uid', label: 'UID' },
            { key: 'errorType', label: 'Error Type' },
            { key: 'subject', label: 'Subject' },
            { key: 'status', label: 'Status' },
            { key: 'dataCrComment', label: 'DataCR Comments' },
            { key: 'attachment', label: 'Attachment' },
            { key: 'lastUpdated', label: 'Last Updated' },
        ];
        
        const dataToExport = tickets.map(ticket => ({
            id: ticket.id,
            uid: ticket.uid,
            errorType: getErrorTypeName(ticket.errorTypeId),
            subject: ticket.subject || '-',
            status: ticket.status,
            dataCrComment: ticket.comment || '-',
            attachment: ticket.attachment ? ticket.attachment.name : '-',
            lastUpdated: new Date(ticket.updatedAt).toLocaleDateString(),
        }));

        const csv = convertToCSV(dataToExport, headers);
        downloadCSV(csv, `my-tickets-${new Date().toISOString().split('T')[0]}.csv`);
    };

    return (
        <Card>
            <CardHeader>
                 <div className="flex justify-between items-center">
                    <div>
                        <CardTitle>My Submitted Tickets</CardTitle>
                        <CardDescription>A list of all the tickets you have submitted.</CardDescription>
                    </div>
                    <Button variant="secondary" size="sm" onClick={handleDownload}>
                        <span className="mr-2">{ICONS.download}</span>
                        Download
                    </Button>
                </div>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Ticket ID</TableHead>
                            <TableHead>UID</TableHead>
                            <TableHead>Error Type</TableHead>
                            <TableHead>Subject</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>DataCR Comments</TableHead>
                            <TableHead>Attachment</TableHead>
                            <TableHead>Last Updated</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {tickets.length > 0 ? tickets.map(ticket => (
                            <TableRow key={ticket.id}>
                                <TableCell>{ticket.id}</TableCell>
                                <TableCell className="font-medium">
                                    <div className="flex items-center gap-2">
                                        <span>{ticket.uid}</span>
                                        <button
                                            onClick={() => handleCopyUid(ticket.uid)}
                                            className="text-slate-400 hover:text-sky-600 p-1 rounded-md transition-colors"
                                            aria-label={`Copy UID ${ticket.uid}`}
                                        >
                                            {copiedUid === ticket.uid ? <span className="text-green-500">{ICONS.check}</span> : ICONS.copy}
                                        </button>
                                    </div>
                                </TableCell>
                                <TableCell>{getErrorTypeName(ticket.errorTypeId)}</TableCell>
                                <TableCell className="text-sm text-slate-600 max-w-xs truncate" title={ticket.subject || ''}>{ticket.subject || '–'}</TableCell>
                                <TableCell><StatusBadge status={ticket.status} /></TableCell>
                                <TableCell className="text-sm text-slate-600 max-w-xs truncate" title={ticket.comment ?? ''}>{ticket.comment || '–'}</TableCell>
                                <TableCell>
                                    {ticket.attachment ? (
                                        <button 
                                            onClick={() => downloadMockAttachment(ticket.attachment!)}
                                            className="flex items-center gap-2 text-slate-600 hover:text-sky-600 hover:underline" 
                                            title={`Download ${ticket.attachment.name} (${(ticket.attachment.size / 1024).toFixed(2)} KB)`}
                                        >
                                            {ICONS.paperclip}
                                            <span className="truncate text-sm">{ticket.attachment.name}</span>
                                        </button>
                                    ) : '–'}
                                </TableCell>
                                <TableCell>{new Date(ticket.updatedAt).toLocaleDateString()}</TableCell>
                            </TableRow>
                        )) : (
                            <TableRow>
                                <TableCell colSpan={8} className="text-center">You haven't submitted any tickets yet.</TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    );
};

export const PreDashboard: React.FC<{ activePage: string, setActivePage: (page: string) => void }> = ({ activePage, setActivePage }) => {
    const { user } = useSessionStore();
    const { tickets, fetchTickets, notifications, kpis, calculateKPIs } = useTicketStore();
    const { errorTypes, fetchAdminData } = useAdminStore();

    const myTickets = useMemo(() => tickets.filter(t => t.preId === user?.id), [tickets, user]);

    useEffect(() => {
        fetchTickets();
        fetchAdminData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    
    useEffect(() => {
        if(user) {
            calculateKPIs(myTickets);
        }
    }, [myTickets, user, calculateKPIs]);

    const myNotifications = notifications.filter(n => n.preId === user?.id);

    const DashboardView = () => {
        const onTicketSubmit = () => {
            // After submission, the form clears itself and shows a success message.
            // We remain on the dashboard page.
        };
        
        return (
            <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    <StatCard title="My Active Tickets" value={kpis.activeTickets} description="Tickets you've submitted that are in progress." />
                    <StatCard title="My Closed Tickets" value={kpis.closedTickets} description="Tickets you've submitted that are resolved." />
                    <StatCard title="My Avg. Resolution Time" value={kpis.avgTimeToSolve} description="Average time taken to resolve your tickets." />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                    <div className="lg:col-span-2">
                        <TicketForm errorTypes={errorTypes} onSubmit={onTicketSubmit} />
                    </div>
                    <div className="lg:col-span-1">
                         <Card>
                            <CardHeader>
                                <CardTitle>System Messages</CardTitle>
                            </CardHeader>
                            <CardContent>
                                {myNotifications.length > 0 ? (
                                    <ul className="space-y-3 max-h-[420px] overflow-y-auto pr-2">
                                        {myNotifications.map(notif => (
                                            <li key={notif.id} className="p-3 bg-sky-50 rounded-lg text-sm">
                                                <div className="flex justify-between items-start gap-4">
                                                    <p className="text-slate-700">{notif.message}</p>
                                                    <span className="text-xs text-slate-500 whitespace-nowrap shrink-0">
                                                        {new Date(notif.timestamp).toLocaleString()}
                                                    </span>
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                ) : <p className="text-sm text-slate-500">No system messages.</p>}
                            </CardContent>
                        </Card>
                    </div>
                </div>
                
                <TicketTable tickets={myTickets} errorTypes={errorTypes} />
            </div>
        );
    }

    const renderPageContent = () => {
        switch(activePage) {
            case 'feedback':
                return (
                    <div className="max-w-2xl mx-auto">
                        <FeedbackForm />
                    </div>
                );
            case 'dashboard':
            default:
                return <DashboardView />;
        }
    }

    return <div className="space-y-6">{renderPageContent()}</div>;
};
