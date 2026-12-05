import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Plus, Send, Star } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import {
  addProjectMilestone,
  fetchMessages,
  fetchMyProjects,
  fetchProjectDetails,
  sendMessage,
  submitReview,
  updateMilestoneStatus,
  updateProjectStatus,
} from '@/services/marketplaceService';
import { formatDateShort } from '@/lib/utils';
import {
  MILESTONE_STATUSES,
  PROJECT_STATUSES,
  type Message,
  type MilestoneStatus,
  type Project,
  type ProjectMilestone,
  type ProjectStatus,
} from '@/types/marketplace';
import {
  Badge,
  Button,
  Card,
  FieldLabel,
  inputBaseClass,
  textareaBaseClass,
} from '@/components/ui/Primitives';

export function ProjectsListPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMyProjects().then((res) => {
      setProjects(res);
      setLoading(false);
    });
  }, []);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold">Projects</h1>
        <p className="text-xs text-zinc-500 dark:text-[#9ca396]">
          Active and completed engineering engagements.
        </p>
      </div>

      {loading ? (
        <Card className="py-10 text-center text-xs text-zinc-500">Loading...</Card>
      ) : projects.length === 0 ? (
        <Card className="py-10 text-center text-sm text-zinc-500">
          No projects yet. Projects are created when a business accepts an engineer&apos;s
          proposal.
        </Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {projects.map((p) => (
            <Card
              key={p.id}
              onClick={() => navigate(`/projects/${p.id}`)}
              className="space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="font-bold">{p.gig?.published_title ?? 'Project'}</div>
                <Badge variant={p.project_status === 'Completed' ? 'mint' : 'lime'}>
                  {p.project_status}
                </Badge>
              </div>
              <div className="text-xs text-zinc-500 dark:text-[#9ca396]">
                {p.gig?.business_display_name} · Started {formatDateShort(p.created_at)}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function ProjectWorkspacePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { profile } = useAuth();

  const [project, setProject] = useState<Project | null>(null);
  const [milestones, setMilestones] = useState<ProjectMilestone[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);

  const [newMilestoneTitle, setNewMilestoneTitle] = useState('');
  const [newMilestoneDesc, setNewMilestoneDesc] = useState('');
  const [chatText, setChatText] = useState('');
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [reviewSent, setReviewSent] = useState(false);

  const load = async () => {
    if (!id) return;
    const details = await fetchProjectDetails(id);
    setProject(details.project);
    setMilestones(details.milestones);
    setConversationId(details.conversationId);
    if (details.conversationId) {
      const msgs = await fetchMessages(details.conversationId);
      setMessages(msgs);
    }
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, [id]);

  if (loading) {
    return (
      <Card className="py-10 text-center text-xs text-zinc-500">
        Loading project workspace...
      </Card>
    );
  }

  if (!project) {
    return (
      <Card className="py-10 text-center text-sm text-zinc-500">
        Project workspace not found or access restricted.
      </Card>
    );
  }

  const handleStatusChange = async (next: ProjectStatus) => {
    await updateProjectStatus(project.id, next);
    await load();
  };

  const handleAddMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMilestoneTitle.trim()) return;
    await addProjectMilestone(project.id, newMilestoneTitle, newMilestoneDesc);
    setNewMilestoneTitle('');
    setNewMilestoneDesc('');
    await load();
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!conversationId || !profile || !chatText.trim()) return;
    await sendMessage(conversationId, profile.id, chatText);
    setChatText('');
    const msgs = await fetchMessages(conversationId);
    setMessages(msgs);
  };

  const handleReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    await submitReview({
      project_id: project.id,
      reviewer_id: profile.id,
      reviewed_user_id: project.engineer_id,
      rating,
      review_text: reviewText,
    });
    setReviewSent(true);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="secondary" size="sm" onClick={() => navigate('/projects')}>
          <ArrowLeft className="h-4 w-4" />
          All Projects
        </Button>

        <select
          className={`${inputBaseClass} w-auto`}
          value={project.project_status}
          onChange={(e) => void handleStatusChange(e.target.value as ProjectStatus)}
        >
          {PROJECT_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      <Card tone="white" className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-bold text-[#111310]">
            {project.gig?.published_title ?? 'Project Workspace'}
          </h1>
          <Badge variant="lime">{project.project_status}</Badge>
        </div>
        <p className="text-xs text-zinc-600">
          {project.gig?.business_display_name} · {project.gig?.locality} · Started{' '}
          {formatDateShort(project.created_at)}
        </p>
      </Card>

      {/* Milestones & Deliverables */}
      <Card className="space-y-4">
        <h2 className="text-base font-bold">Milestones & Deliverables</h2>

        <div className="space-y-2.5">
          {milestones.map((m) => (
            <div
              key={m.id}
              className="flex flex-col gap-2 rounded-2xl border border-black/10 p-3.5 sm:flex-row sm:items-center sm:justify-between dark:border-white/10"
            >
              <div>
                <div className="text-sm font-bold">{m.title}</div>
                {m.description && (
                  <div className="text-xs text-zinc-500 dark:text-[#9ca396]">
                    {m.description}
                  </div>
                )}
              </div>

              <select
                className={`${inputBaseClass} w-auto min-h-[36px] py-1 text-xs`}
                value={m.status}
                onChange={(e) =>
                  void updateMilestoneStatus(m.id, e.target.value as MilestoneStatus).then(
                    load
                  )
                }
              >
                {MILESTONE_STATUSES.map((ms) => (
                  <option key={ms} value={ms}>
                    {ms}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddMilestone} className="grid gap-2 sm:grid-cols-3 pt-2">
          <input
            type="text"
            className={inputBaseClass}
            placeholder="New milestone title..."
            value={newMilestoneTitle}
            onChange={(e) => setNewMilestoneTitle(e.target.value)}
          />
          <input
            type="text"
            className={inputBaseClass}
            placeholder="Deliverable details..."
            value={newMilestoneDesc}
            onChange={(e) => setNewMilestoneDesc(e.target.value)}
          />
          <Button type="submit" variant="secondary">
            <Plus className="h-4 w-4" />
            Add Milestone
          </Button>
        </form>
      </Card>

      {/* Project Communication */}
      <Card className="space-y-3">
        <h2 className="text-base font-bold">Project Communication</h2>
        <div className="max-h-64 space-y-2 overflow-y-auto rounded-2xl border border-black/10 p-3 dark:border-white/10">
          {messages.length === 0 ? (
            <p className="py-6 text-center text-xs text-zinc-500">
              No messages yet. Start coordinating deliverables here.
            </p>
          ) : (
            messages.map((msg) => {
              const mine = msg.sender_id === profile?.id;
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-xs ${
                      mine
                        ? 'bg-[#CCF033] text-[#111310] font-semibold'
                        : 'bg-[#CBE6D4]/20 text-zinc-800 dark:text-zinc-100'
                    }`}
                  >
                    {msg.message_body}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <form onSubmit={handleSendChat} className="flex gap-2">
          <input
            type="text"
            className={inputBaseClass}
            placeholder="Write a project update or message..."
            value={chatText}
            onChange={(e) => setChatText(e.target.value)}
          />
          <Button type="submit" variant="accent" disabled={!conversationId}>
            <Send className="h-4 w-4" />
            Send
          </Button>
        </form>
      </Card>

      {/* Completion Review */}
      {project.project_status === 'Completed' && (
        <Card tone="mint" className="space-y-3 text-[#111310]">
          <div className="flex items-center gap-2 font-bold">
            <CheckCircle2 className="h-5 w-5" />
            Project Completed — Leave a Review
          </div>
          {reviewSent ? (
            <p className="text-xs font-bold">Thank you! Your review has been recorded.</p>
          ) : (
            <form onSubmit={handleReview} className="space-y-3">
              <div>
                <FieldLabel>Rating (1–5)</FieldLabel>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRating(n)}
                      className={`rounded-full p-2 ${
                        n <= rating ? 'bg-[#CCF033] text-[#111310]' : 'bg-white/60'
                      }`}
                    >
                      <Star className="h-4 w-4 fill-current" />
                    </button>
                  ))}
                </div>
              </div>
              <textarea
                rows={2}
                className={textareaBaseClass}
                placeholder="Share feedback on delivery and collaboration..."
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
              />
              <Button type="submit" variant="primary" size="sm">
                Submit Review
              </Button>
            </form>
          )}
        </Card>
      )}
    </div>
  );
}
