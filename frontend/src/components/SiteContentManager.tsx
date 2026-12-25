import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Image as ImageIcon, Megaphone, Pencil, Plus, Save, Trash2, Video } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Panel } from "@/components/Bits";
import { api } from "@/lib/api";
import {
  DEFAULT_SITE_CONTENT,
  SITE_CONTENT_QUERY_KEY,
  normalizeSiteContent,
  type HeroMedia,
  type PublicPost,
  type PublicPostType,
  type SiteContent,
} from "@/lib/site-content";
import { cn } from "@/lib/utils";

const postTypes: { value: PublicPostType; label: string }[] = [
  { value: "ALERT", label: "Critical alert" },
  { value: "WARNING", label: "Warning" },
  { value: "ADVISORY", label: "Public advisory" },
];

function makeId(prefix: string) {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? `${prefix}-${crypto.randomUUID()}`
    : `${prefix}-${Date.now()}`;
}

export function SiteContentManager() {
  const queryClient = useQueryClient();
  const contentQuery = useQuery({
    queryKey: SITE_CONTENT_QUERY_KEY,
    queryFn: () => api<unknown>("/site-content"),
    retry: false,
    staleTime: 60_000,
  });
  const [draft, setDraft] = useState<SiteContent | null>(null);
  const [mediaUrl, setMediaUrl] = useState("");
  const [mediaCaption, setMediaCaption] = useState("");
  const [mediaKind, setMediaKind] = useState<"image" | "video">("image");
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [postForm, setPostForm] = useState({ title: "", body: "", type: "ADVISORY" as PublicPostType });
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [postMedia, setPostMedia] = useState<{ mediaUrl?: string; mediaKind?: "image" | "video" }>({});

  const uploadPostMedia = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const result = await api<{ url?: string }>("/admin/site-content/media", { method: "POST", form });
      if (!result.url) throw new Error("The uploaded file did not return a public link");
      setPostMedia({ mediaUrl: result.url, mediaKind: file.type.startsWith("video/") ? "video" : "image" });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not upload this file");
    } finally {
      setUploading(false);
    }
  };
  const content = draft ?? normalizeSiteContent(contentQuery.data ?? DEFAULT_SITE_CONTENT);

  const saveContent = useMutation({
    mutationFn: (next: SiteContent) => api<unknown>("/admin/site-content", { method: "PUT", body: next }),
    onSuccess: (saved, variables) => {
      const normalized = saved ? normalizeSiteContent(saved) : variables;
      queryClient.setQueryData(SITE_CONTENT_QUERY_KEY, normalized);
      setDraft(null);
      toast.success("Website content saved");
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Could not publish website content");
    },
  });

  const updateContent = (update: (current: SiteContent) => SiteContent) => {
    setDraft((current) => update(current ?? normalizeSiteContent(contentQuery.data ?? DEFAULT_SITE_CONTENT)));
  };

  // for post switches and delete: change and save in one step
  const saveNow = (update: (current: SiteContent) => SiteContent) => {
    const next = update(content);
    setDraft(next);
    saveContent.mutate(next);
  };

  const addMedia = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    let url = mediaUrl.trim();
    if (mediaFile) {
      setUploading(true);
      try {
        const form = new FormData();
        form.append("file", mediaFile);
        const result = await api<{ url?: string }>("/admin/site-content/media", { method: "POST", form });
        if (!result.url) throw new Error("The uploaded file did not return a public link");
        url = result.url;
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Could not upload this file");
        setUploading(false);
        return;
      }
      setUploading(false);
    }
    if (!url) {
      toast.error("Choose a photo/video or enter its public link");
      return;
    }
    const newItem: HeroMedia = {
      id: makeId("hero"),
      url,
      kind: mediaKind,
      caption: mediaCaption.trim() || "ResQBD emergency response",
      active: true,
      order: content.heroMedia.length,
    };
    updateContent((current) => ({ ...current, heroMedia: [...current.heroMedia, newItem] }));
    setMediaUrl("");
    setMediaCaption("");
    setMediaFile(null);
    event.currentTarget.reset();
  };

  const moveMedia = (id: string, direction: -1 | 1) => {
    updateContent((current) => {
      const sorted = [...current.heroMedia].sort((a, b) => a.order - b.order);
      const index = sorted.findIndex((item) => item.id === id);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= sorted.length) return current;
      const first = sorted[index];
      const second = sorted[target];
      if (!first || !second) return current;
      sorted[index] = second;
      sorted[target] = first;
      return { ...current, heroMedia: sorted.map((item, order) => ({ ...item, order })) };
    });
  };

  const submitPost = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const title = postForm.title.trim();
    const body = postForm.body.trim();
    if (!title || !body) {
      toast.error("Add a title and message before saving the post");
      return;
    }
    const post: PublicPost = {
      id: editingPostId ?? makeId("post"),
      title,
      body,
      type: postForm.type,
      active: editingPostId ? content.posts.find((item) => item.id === editingPostId)?.active ?? true : true,
      createdAt: new Date().toISOString(),
      ...postMedia,
    };
    // posts are saved to the server at once, no separate Publish step
    const next: SiteContent = {
      ...content,
      posts: editingPostId
        ? content.posts.map((item) => (item.id === editingPostId ? post : item))
        : [post, ...content.posts],
    };
    setDraft(next);
    saveContent.mutate(next);
    setPostForm({ title: "", body: "", type: "ADVISORY" });
    setPostMedia({});
    setEditingPostId(null);
  };

  const startEditingPost = (post: PublicPost) => {
    setEditingPostId(post.id);
    setPostForm({ title: post.title, body: post.body, type: post.type });
    setPostMedia(post.mediaUrl ? { mediaUrl: post.mediaUrl, mediaKind: post.mediaKind ?? "image" } : {});
  };

  return (
    <div className="space-y-4">
      {contentQuery.error && (
        <div role="status" className="border-l-4 border-high bg-high-soft px-4 py-3 text-sm text-foreground">
          The content service is not available yet. Uploaded photos, videos, and posts can only appear for everyone after shared publishing is enabled on the ResQBD server.
        </div>
      )}

      <Panel
        title="Hero photos and videos"
        right={
          <div className="flex items-center gap-2">
            <span className="hidden text-xs text-muted-foreground sm:inline">{draft ? "Unsaved changes" : "Current version"}</span>
            <Button size="sm" disabled={!draft || saveContent.isPending} onClick={() => saveContent.mutate(content)}>
              <Save />{saveContent.isPending ? "Publishing…" : "Publish changes"}
            </Button>
          </div>
        }
      >
        <p className="mb-4 text-xs leading-5 text-muted-foreground">Choose the items that move across the homepage and set their order.</p>
        <form className="grid gap-3 border-b border-border pb-4 md:grid-cols-2" onSubmit={addMedia}>
          <div className="flex gap-2 md:col-span-2">
            <Button type="button" size="sm" variant={mediaKind === "image" ? "default" : "outline"} onClick={() => setMediaKind("image")}><ImageIcon />Photo</Button>
            <Button type="button" size="sm" variant={mediaKind === "video" ? "default" : "outline"} onClick={() => setMediaKind("video")}><Video />Video</Button>
          </div>
          <Input aria-label="Public photo or video link" type="url" placeholder="Public photo or video link" value={mediaUrl} onChange={(event) => setMediaUrl(event.target.value)} />
          <Input aria-label="Upload photo or video" type="file" accept={mediaKind === "image" ? "image/*" : "video/mp4,video/webm,video/quicktime"} onChange={(event) => setMediaFile(event.target.files?.[0] ?? null)} />
          <Input aria-label="Media caption" placeholder="Short caption (optional)" value={mediaCaption} onChange={(event) => setMediaCaption(event.target.value)} />
          <Button type="submit" disabled={uploading}><Plus />{uploading ? "Uploading…" : "Add to homepage"}</Button>
        </form>

        <div className="divide-y divide-border">
          {content.heroMedia.length === 0 && <p className="py-5 text-sm text-muted-foreground">No homepage media selected.</p>}
          {[...content.heroMedia].sort((a, b) => a.order - b.order).map((item, index, list) => (
            <div key={item.id} className="grid grid-cols-[5.5rem_minmax(0,1fr)_auto] items-center gap-3 py-3">
              <div className="aspect-video overflow-hidden rounded-md bg-muted">
                {item.kind === "video" ? <video src={item.url} className="h-full w-full object-cover" muted playsInline controls /> : <img src={item.url} alt={item.caption} className="h-full w-full object-cover" />}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{item.caption}</p>
                <p className="truncate text-[10px] text-muted-foreground">{item.kind === "video" ? "Video" : "Photo"} · {item.url}</p>
              </div>
              <div className="flex items-center gap-1">
                <Switch checked={item.active} onCheckedChange={(active) => updateContent((current) => ({ ...current, heroMedia: current.heroMedia.map((media) => media.id === item.id ? { ...media, active } : media) }))} aria-label={`Show ${item.caption} on homepage`} />
                <Button type="button" size="icon" variant="ghost" title="Move up" aria-label="Move up" disabled={index === 0} onClick={() => moveMedia(item.id, -1)}><ArrowUp /></Button>
                <Button type="button" size="icon" variant="ghost" title="Move down" aria-label="Move down" disabled={index === list.length - 1} onClick={() => moveMedia(item.id, 1)}><ArrowDown /></Button>
                <Button type="button" size="icon" variant="ghost" title="Remove media" aria-label="Remove media" onClick={() => updateContent((current) => ({ ...current, heroMedia: current.heroMedia.filter((media) => media.id !== item.id) }))}><Trash2 /></Button>
              </div>
            </div>
          ))}
        </div>
      </Panel>

      <Panel title="Public posts and notices" right={<span className="flex items-center gap-1 text-xs text-muted-foreground"><Megaphone className="h-4 w-4" />{content.posts.length} total</span>}>
        <form className="space-y-3 border-b border-border pb-4" onSubmit={submitPost}>
          <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto]">
            <Input aria-label="Post title" placeholder="Notice title" value={postForm.title} onChange={(event) => setPostForm((current) => ({ ...current, title: event.target.value }))} />
            <div className="flex flex-wrap gap-2">
              {postTypes.map((type) => <Button key={type.value} type="button" size="sm" variant={postForm.type === type.value ? "default" : "outline"} onClick={() => setPostForm((current) => ({ ...current, type: type.value }))}>{type.label}</Button>)}
            </div>
          </div>
          <Textarea aria-label="Post message" placeholder="Notice details" rows={3} value={postForm.body} onChange={(event) => setPostForm((current) => ({ ...current, body: event.target.value }))} />
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <label className="font-semibold">Photo or video (optional)
              <Input type="file" accept="image/*,video/mp4,video/webm" disabled={uploading} className="mt-1" onChange={(event) => { void uploadPostMedia(event.target.files?.[0]); event.target.value = ""; }} />
            </label>
            {uploading && <span>Uploading…</span>}
            {postMedia.mediaUrl && (
              <>
                {postMedia.mediaKind === "video" ? <video src={postMedia.mediaUrl} className="h-20 rounded-md" controls /> : <img src={postMedia.mediaUrl} alt="" className="h-20 rounded-md" />}
                <Button type="button" size="sm" variant="ghost" onClick={() => setPostMedia({})}>Remove</Button>
              </>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={uploading}><Pencil />{editingPostId ? "Update post" : "Add post"}</Button>
            <Button type="button" variant="outline" disabled={!draft || saveContent.isPending} onClick={() => saveContent.mutate(content)}><Save />{saveContent.isPending ? "Publishing…" : "Publish changes"}</Button>
            {editingPostId && <Button type="button" variant="outline" onClick={() => { setEditingPostId(null); setPostMedia({}); setPostForm({ title: "", body: "", type: "ADVISORY" }); }}>Cancel edit</Button>}
          </div>
        </form>
        <div className="divide-y divide-border">
          {content.posts.length === 0 && <p className="py-5 text-sm text-muted-foreground">No public posts yet.</p>}
          {content.posts.map((post) => (
            <article key={post.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold">{post.title}</p>
                  <span className={cn("text-[10px] font-semibold uppercase", post.type === "ALERT" ? "text-critical" : post.type === "WARNING" ? "text-high" : "text-low")}>{postTypes.find((type) => type.value === post.type)?.label}</span>
                </div>
                <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{post.body}</p>
              </div>
              <div className="flex items-center gap-2">
                <Switch checked={post.active} disabled={saveContent.isPending} onCheckedChange={(active) => saveNow((current) => ({ ...current, posts: current.posts.map((item) => item.id === post.id ? { ...item, active } : item) }))} aria-label={`Publish ${post.title}`} />
                <Button type="button" size="sm" variant="outline" onClick={() => startEditingPost(post)}><Pencil />Edit</Button>
                <Button type="button" size="icon" variant="ghost" title="Delete post" aria-label="Delete post" onClick={() => saveNow((current) => ({ ...current, posts: current.posts.filter((item) => item.id !== post.id) }))}><Trash2 /></Button>
              </div>
            </article>
          ))}
        </div>
      </Panel>
    </div>
  );
}