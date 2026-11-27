"use client"
import LoaderButton from '@/components/custom/LoaderButton';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { useQueries } from '@/hooks/useQueries';
import React, { useState } from 'react'

function CloseQueryDialog({ open, onOpenChange, queryId }) {
    const { closeQuery } = useQueries();
    const [message, setMessage] = useState("");

    const handleCloseQuery = async () => {
        try {
            await closeQuery.mutateAsync({ queryId: queryId, closingMessage: message.trim() })
            setMessage("")
            onOpenChange(false)
        } catch (error) {
            console.log(error)
        }
    }


    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Close Query</DialogTitle>
                </DialogHeader>
                <div className="py-4 space-y-3">
                    <p className="text-sm text-slate-600">Are you sure you want to close this query?</p>
                    <Textarea
                        rows={3}
                        placeholder="Resolution / closing comment (optional)…"
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                    />
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>
                        Cancel
                    </Button>
                    <LoaderButton
                        loading={closeQuery.isPending}
                        disabled={closeQuery.isPending}
                        variant="destructive"
                        onClick={handleCloseQuery}
                    >
                        Close Query
                    </LoaderButton>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

export default CloseQueryDialog