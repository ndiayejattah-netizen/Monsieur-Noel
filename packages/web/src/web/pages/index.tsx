import { useState, useRef, useEffect, useCallback } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import {
  Send, Paperclip, X, ChevronDown, Languages,
  FileText, Home, Heart, Building, Calculator, Banknote, Users,
  Loader2
} from "lucide-react";

const LANGUAGES = [
  { code: "fr", label: "Français", flag: "🇫🇷" },
  { code: "en", label: "English", flag: "🇬🇧" },
  { code: "ar", label: "العربية", flag: "🇸🇦" },
  { code: "ff", label: "Pular/Peul", flag: "🌍" },
  { code: "wo", label: "Wolof", flag: "🇸🇳" },
];

const QUICK_TOPICS = [
  { icon: <FileText size={16} />, label: "Demande d'asile", label_en: "Asylum request" },
  { icon: <Building size={16} />, label: "Préfecture", label_en: "Prefecture" },
  { icon: <Heart size={16} />, label: "Santé / AME", label_en: "Health / AME" },
  { icon: <Home size={16} />, label: "Logement", label_en: "Housing" },
  { icon: <Calculator size={16} />, label: "CAF", label_en: "CAF" },
  { icon: <Banknote size={16} />, label: "Impôts", label_en: "Taxes" },
  { icon: <Users size={16} />, label: "Regroupement familial", label_en: "Family reunification" },
];

const GREETINGS: Record<string, string> = {
  fr: "Bonjour 👋 Je suis **Monsieur Noël**, votre assistant pour les démarches administratives en France. Je peux vous aider pour la CAF, la préfecture, la demande d'asile, le logement, la santé, les impôts et d'autres démarches. Dites-moi simplement ce dont vous avez besoin.",
  en: "Hello 👋 I am **Monsieur Noël**, your assistant for administrative procedures in France. I can help you with CAF, the prefecture, asylum applications, housing, health insurance, taxes, and more. Just tell me what you need.",
  ar: "مرحباً 👋 أنا **مسيو نويل**، مساعدك للإجراءات الإدارية في فرنسا. يمكنني مساعدتك في CAF، والمحافظة، وطلب اللجوء، والسكن، والتأمين الصحي، والضرائب وغيرها. أخبرني فقط بما تحتاجه.",
  ff: "Ɓoɗɗum 👋 Miin **Monsieur Noël**, ballitorde maa e yiytaade golle e Faransi. Mi waawi wallitde ma e CAF, préfecture, demandays d'asile, wuro, kaaɗdi, e hakkunde.",
  wo: "Mangi dem 👋 Maa ngi **Monsieur Noël**, booloo maa ci dëkk Faransi. Mangi dem soxor na la ci CAF, préfecture, asile, kër, santé, impôts ak yeneen yëf.",
};

function formatMessage(content: string) {
  // Convert markdown-like formatting to HTML
  let html = content
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.*?)\*/g, "<em>$1</em>")
    .replace(/\n\n/g, "</p><p>")
    .replace(/\n/g, "<br/>");
  return `<p>${html}</p>`;
}

function TypingIndicator() {
  return (
    <div className="flex items-end gap-3 message-enter">
      <div
        className="w-9 h-9 rounded-full flex-shrink-0 overflow-hidden"
      >
        <img src="/logo-monsieur-noel.png?v=2" alt="Monsieur Noël" className="w-full h-full object-cover" />
      </div>
      <div
        className="px-4 py-3 rounded-2xl rounded-bl-sm flex items-center gap-1.5"
        style={{ background: "var(--bot-bubble)" }}
      >
        <span className="typing-dot w-2 h-2 rounded-full inline-block" style={{ background: "var(--primary-light)" }} />
        <span className="typing-dot w-2 h-2 rounded-full inline-block" style={{ background: "var(--primary-light)" }} />
        <span className="typing-dot w-2 h-2 rounded-full inline-block" style={{ background: "var(--primary-light)" }} />
      </div>
    </div>
  );
}

export default function ChatPage() {
  const [lang, setLang] = useState<string>("fr");
  const [langOpen, setLangOpen] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadPreview, setUploadPreview] = useState<string | null>(null);
  const [hasStarted, setHasStarted] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const [input, setInput] = useState("");
  const { messages, sendMessage, status } = useChat({
    transport: new DefaultChatTransport({ api: "/api/agent/messages" }),
  });

  const isLoading = status === "streaming" || status === "submitted";
  const selectedLang = LANGUAGES.find((l) => l.code === lang)!;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => setUploadPreview(ev.target?.result as string);
    reader.readAsDataURL(file);
  };

  const handleSend = useCallback(async () => {
    const text = input.trim();
    if (!text && !uploadFile) return;

    setHasStarted(true);

    let fullText = text;
    if (uploadFile) {
      fullText = text
        ? `[Photo de courrier jointe]\n${text}`
        : "[Photo de courrier jointe - Pouvez-vous m'expliquer ce document?]";
    }

    setUploadFile(null);
    setUploadPreview(null);

    sendMessage({ text: fullText });
    setInput("");
  }, [input, uploadFile, sendMessage, setInput]);

  const handleTopicClick = (label: string) => {
    setHasStarted(true);
    sendMessage({ text: `Je voudrais de l'aide pour : ${label}` });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Auto-resize textarea
  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    const ta = e.target;
    ta.style.height = "auto";
    ta.style.height = Math.min(ta.scrollHeight, 120) + "px";
  };

  return (
    <div className="flex flex-col h-screen" style={{ background: "var(--bg)" }}>
      {/* Header */}
      <header
        className="flex items-center justify-between px-4 py-3 shadow-md z-10"
        style={{ background: "var(--primary)" }}
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-white/30">
            <img src="/logo-monsieur-noel.png?v=2" alt="Monsieur Noël" className="w-full h-full object-cover" />
          </div>
          <div>
            <h1 className="text-white font-bold text-base leading-tight">Monsieur Noël</h1>
            <p className="text-xs" style={{ color: "rgba(255,255,255,0.65)" }}>
              Assistant administratif
            </p>
          </div>
        </div>

        {/* Language selector */}
        <div className="relative">
          <button
            onClick={() => setLangOpen((v) => !v)}
            className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium cursor-pointer"
            style={{ background: "rgba(255,255,255,0.12)", color: "white" }}
          >
            <Languages size={15} />
            <span>{selectedLang.flag} {selectedLang.label}</span>
            <ChevronDown size={13} />
          </button>
          {langOpen && (
            <div
              className="absolute right-0 mt-2 w-44 rounded-xl shadow-xl overflow-hidden z-50"
              style={{ background: "var(--surface)", border: "1px solid var(--border)" }}
            >
              {LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  className="w-full flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-blue-50 transition-colors cursor-pointer"
                  style={{ color: lang === l.code ? "var(--primary)" : "var(--text-primary)", fontWeight: lang === l.code ? 600 : 400 }}
                  onClick={() => { setLang(l.code); setLangOpen(false); }}
                >
                  <span>{l.flag}</span> {l.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </header>

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto px-4 py-6" style={{ maxHeight: "calc(100vh - 130px)" }}>
        <div className="max-w-2xl mx-auto flex flex-col gap-5">

          {/* Welcome state */}
          {!hasStarted && messages.length === 0 && (
            <div className="flex flex-col gap-6">
              {/* Bot greeting */}
              <div className="flex items-start gap-3 message-enter">
                <div className="w-9 h-9 rounded-full overflow-hidden flex-shrink-0">
                  <img src="/logo-monsieur-noel.png?v=2" alt="Monsieur Noël" className="w-full h-full object-cover" />
                </div>
                <div
                  className="px-4 py-3.5 rounded-2xl rounded-tl-sm bot-content max-w-[85%]"
                  style={{ background: "var(--bot-bubble)", color: "var(--text-primary)" }}
                >
                  <p className="text-sm leading-relaxed">
                    Bonjour 👋 Je suis <strong>Monsieur Noël</strong>, votre assistant pour les démarches administratives en France.
                    Je peux vous aider pour la <strong>CAF</strong>, la <strong>préfecture</strong>, la <strong>demande d'asile</strong>, le <strong>logement</strong>, la <strong>santé</strong>, les <strong>impôts</strong> et d'autres démarches.
                  </p>
                  <p className="text-sm leading-relaxed mt-2">Dites-moi simplement ce dont vous avez besoin. 😊</p>
                </div>
              </div>

              {/* Quick topics */}
              <div>
                <p className="text-xs font-medium mb-3" style={{ color: "var(--text-secondary)" }}>
                  Choisissez un sujet ou posez votre question :
                </p>
                <div className="flex flex-wrap gap-2">
                  {QUICK_TOPICS.map((t) => (
                    <button
                      key={t.label}
                      onClick={() => handleTopicClick(t.label)}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium cursor-pointer transition-all hover:shadow-md"
                      style={{
                        background: "var(--surface)",
                        border: "1.5px solid var(--border)",
                        color: "var(--primary)",
                      }}
                    >
                      {t.icon}
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Messages */}
          {messages.map((msg) => {
            const isUser = msg.role === "user";
            const content = msg.parts
              .filter((p) => p.type === "text")
              .map((p) => (p as { type: "text"; text: string }).text)
              .join("");

            return (
              <div
                key={msg.id}
                className={`flex items-end gap-3 message-enter ${isUser ? "flex-row-reverse" : ""}`}
              >
                {!isUser && (
                  <div className="w-9 h-9 rounded-full overflow-hidden flex-shrink-0">
                    <img src="/logo-monsieur-noel.png?v=2" alt="Monsieur Noël" className="w-full h-full object-cover" />
                  </div>
                )}
                <div
                  className={`px-4 py-3.5 rounded-2xl text-sm leading-relaxed max-w-[80%] ${
                    isUser ? "rounded-br-sm text-white" : "rounded-bl-sm bot-content"
                  }`}
                  style={{
                    background: isUser ? "var(--user-bubble)" : "var(--bot-bubble)",
                    color: isUser ? "white" : "var(--text-primary)",
                  }}
                >
                  {isUser ? (
                    <span style={{ whiteSpace: "pre-wrap" }}>{content}</span>
                  ) : (
                    <div dangerouslySetInnerHTML={{ __html: formatMessage(content) }} />
                  )}
                </div>
              </div>
            );
          })}

          {/* Typing indicator */}
          {isLoading && <TypingIndicator />}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input area */}
      <div
        className="px-4 py-3 border-t"
        style={{ background: "var(--surface)", borderColor: "var(--border)" }}
      >
        <div className="max-w-2xl mx-auto">
          {/* Upload preview */}
          {uploadPreview && (
            <div className="mb-2 upload-preview-enter">
              <div className="relative inline-block">
                <img
                  src={uploadPreview}
                  alt="Aperçu"
                  className="h-16 w-16 object-cover rounded-xl"
                  style={{ border: "2px solid var(--primary-light)" }}
                />
                <button
                  onClick={() => { setUploadFile(null); setUploadPreview(null); }}
                  className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full flex items-center justify-center cursor-pointer"
                  style={{ background: "var(--error)" }}
                >
                  <X size={11} color="white" />
                </button>
              </div>
            </div>
          )}

          <div
            className="flex items-end gap-2 rounded-2xl px-3 py-2"
            style={{ border: "1.5px solid var(--border)", background: "var(--bg)" }}
          >
            {/* Attach button */}
            <button
              onClick={() => fileInputRef.current?.click()}
              className="p-2 rounded-xl cursor-pointer transition-colors hover:bg-blue-50 flex-shrink-0"
              style={{ color: "var(--primary-light)" }}
              title="Joindre une photo de courrier"
            >
              <Paperclip size={18} />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />

            {/* Textarea */}
            <textarea
              ref={textareaRef}
              value={input}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              placeholder="Posez votre question ici..."
              rows={1}
              className="flex-1 resize-none bg-transparent text-sm outline-none leading-relaxed"
              style={{
                color: "var(--text-primary)",
                fontFamily: "'Poppins', sans-serif",
                minHeight: "28px",
                maxHeight: "120px",
              }}
              disabled={isLoading}
            />

            {/* Send button */}
            <button
              onClick={handleSend}
              disabled={isLoading || (!input.trim() && !uploadFile)}
              className="p-2 rounded-xl cursor-pointer transition-all flex-shrink-0 disabled:opacity-40"
              style={{
                background: "var(--primary)",
                color: "white",
              }}
            >
              {isLoading ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
            </button>
          </div>

          <p className="text-center text-xs mt-2" style={{ color: "var(--text-secondary)" }}>
            📸 Vous pouvez joindre une photo de courrier pour que je vous l'explique
          </p>
        </div>
      </div>
    </div>
  );
}
