import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, MessageSquare, Send } from 'lucide-react';
import { getSupabaseClient } from '@/db/supabaseClient';
import { useAuth } from '@/context/AuthContext';
import {
  fetchMessages,
  markNotificationRead,
  sendMessage,
} from '@/services/marketplaceService';
import { formatDateShort } from '@/lib/utils';
import type { Conversation, Message } from '@/types/marketplace';
import { Badge, Button, Card, inputBaseClass } from '@/components/ui/Primitives';

export function MessagesPage() {
  const navigate = useNavigate();
  const { profile, notifications, refreshProfile } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConv, setActiveConv] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState('');

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase || !profile) return;
    supabase
      .from('conversations')
      .select('*')
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        const list = (data as Conversation[]) ?? [];
        setConversations(list);
        if (list.length > 0 && !activeConv) {
          setActiveConv(list[0]);
        }
      });
  }, [profile]);

  useEffect(() => {
    if (!activeConv) return;
    fetchMessages(activeConv.id).then(setMessages);
  }, [activeConv]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConv || !profile || !text.trim()) return;
    await sendMessage(activeConv.id, profile.id, text);
    setText('');
    const msgs = await fetchMessages(activeConv.id);
    setMessages(msgs);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold">Messages & Notifications</h1>
        <p className="text-xs text-zinc-500 dark:text-[#9ca396]">
          Application discussions, project threads, and event alerts.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Notifications */}
        <Card className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold">
            <Bell className="h-4 w-4 text-[#CCF033]" />
            Notifications ({notifications.length})
          </div>
          {notifications.length === 0 ? (
            <p className="text-xs text-zinc-500">No notifications yet.</p>
          ) : (
            <div className="space-y-2">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  onClick={() => {
                    if (!n.is_read) {
                      void markNotificationRead(n.id).then(refreshProfile);
                    }
                    if (n.link_url) navigate(n.link_url);
                  }}
                  className="cursor-pointer rounded-2xl border border-black/10 p-3 text-xs hover:border-[#CCF033] dark:border-white/10"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold">{n.title}</span>
                    {!n.is_read && <Badge variant="lime">New</Badge>}
                  </div>
                  <p className="mt-1 text-zinc-500 dark:text-[#9ca396]">{n.body}</p>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Conversations */}
        <Card className="lg:col-span-2 flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between gap-2 border-b border-black/8 pb-2.5 dark:border-white/8">
            <div className="flex items-center gap-2 text-sm font-bold">
              <MessageSquare className="h-4 w-4 text-[#CBE6D4]" />
              Conversations ({conversations.length})
            </div>
            {conversations.length > 0 && (
              <div className="flex gap-1.5 overflow-x-auto">
                {conversations.map((c, idx) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setActiveConv(c)}
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      activeConv?.id === c.id
                        ? 'bg-[#CBE6D4] text-[#111310]'
                        : 'bg-black/5 text-zinc-500 dark:bg-white/10'
                    }`}
                  >
                    Thread #{idx + 1}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="min-h-[220px] max-h-80 space-y-2 overflow-y-auto py-2">
            {!activeConv ? (
              <p className="py-12 text-center text-xs text-zinc-500">
                No active conversations yet. Conversations open automatically when you
                apply for a gig or start a project.
              </p>
            ) : messages.length === 0 ? (
              <p className="py-12 text-center text-xs text-zinc-500">
                Thread started {formatDateShort(activeConv.created_at)}. Send a message
                below.
              </p>
            ) : (
              messages.map((m) => {
                const mine = m.sender_id === profile?.id;
                return (
                  <div
                    key={m.id}
                    className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[78%] rounded-2xl px-3.5 py-2 text-xs ${
                        mine
                          ? 'bg-[#CCF033] text-[#111310] font-semibold'
                          : 'bg-[#CBE6D4]/20'
                      }`}
                    >
                      {m.message_body}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {activeConv && (
            <form onSubmit={handleSend} className="flex gap-2">
              <input
                type="text"
                className={inputBaseClass}
                placeholder="Type a message..."
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
              <Button type="submit" variant="accent">
                <Send className="h-4 w-4" />
                Send
              </Button>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
