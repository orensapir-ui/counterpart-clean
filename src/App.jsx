import { useState, useEffect, useRef, useCallback } from "react";
import * as mammoth from 'mammoth';

// ═══════════════════════════════════════════════════════════════════
// COUNTERPART — Negotiation Simulation Platform v2.0 (Clean)
// Generic, no pre-loaded case data. User-defined context, characters, phases.
// ═══════════════════════════════════════════════════════════════════

// ── Negotiation Knowledge Base ─────────────────────────────────────

const KNOWLEDGE_BASE = {
  central_finding: "Harvard research attributes 80% of negotiation success to preparation quality — not personality, not tactical skill.",
  pillars: {
    structure: "BATNA & ZOPA: Strengthen your walk-away alternative. Map the zone of possible agreement. Never reveal your reservation point. Strategic adaptability — switching between integrative and distributive modes — is the most under-developed competency.",
    psychology: "Anchoring, fixed-pie error, loss aversion, and overconfidence systematically distort judgment. Tactical empathy — acknowledging the counterpart's emotional reality without conceding on substance — unlocks movement when logic cannot.",
    context: "Power is largely perceptual. Cross-cultural failures are about misread communication, authority structure, and timing expectations. Prior history cannot be reset; it can only be acknowledged."
  },
  game_theory: "Nash Equilibrium reveals why rational actors produce suboptimal outcomes. Iterated games and the Folk Theorem explain why cooperation emerges in long-term relationships. The single most effective way to induce cooperation is to make the game repeated — create a plausible future in which they need you again.",
  stakeholder_roles: ["Decision Maker", "Budget Owner", "Influencer", "Champion", "Blocker", "Gatekeeper"],
  voss_principle: "You're going to be more prosperous being collaborative than cutthroat.",
  ury_insight: "There isn't just one table — you have at least three tables in play."
};

// ── Styles ─────────────────────────────────────────────────────────

const FONTS_LINK = "https://fonts.googleapis.com/css2?family=DM+Sans:ital,wght@0,400;0,500;0,600;0,700&family=JetBrains+Mono:wght@400;500&display=swap";

const cssVars = `
@import url('${FONTS_LINK}');
:root {
  --font-body: 'DM Sans', sans-serif;
  --font-mono: 'JetBrains Mono', monospace;
  --color-bg: #0b0e14;
  --color-surface: #12161f;
  --color-surface-hover: #181d28;
  --color-surface-active: #1e2433;
  --color-border: #1e2433;
  --color-border-light: #2a3144;
  --color-text: #e2e8f0;
  --color-text-secondary: #8892a8;
  --color-text-muted: #5a6478;
  --color-primary: #6366f1;
  --color-primary-hover: #5558e6;
  --color-primary-glow: rgba(99,102,241,0.15);
  --color-accent-amber: #f59e0b;
  --color-accent-emerald: #10b981;
  --color-accent-rose: #f43f5e;
  --color-accent-sky: #38bdf8;
  --color-critical: #ef4444;
  --color-high: #f97316;
  --color-moderate: #eab308;
  --color-low: #6b7280;
  --radius-sm: 6px;
  --radius-md: 10px;
  --radius-lg: 14px;
  --shadow-sm: 0 1px 3px rgba(0,0,0,0.3);
  --shadow-md: 0 4px 16px rgba(0,0,0,0.3);
  --shadow-lg: 0 8px 32px rgba(0,0,0,0.4);
  --transition: 180ms ease;
}
* { margin:0; padding:0; box-sizing:border-box; }
body { font-family:var(--font-body); background:var(--color-bg); color:var(--color-text); line-height:1.6; }
`;

// ── Utility Components ─────────────────────────────────────────────

const Badge = ({ children, color = "primary", size = "sm" }) => {
  const colors = {
    primary: { bg: "rgba(99,102,241,0.15)", text: "#818cf8" },
    amber: { bg: "rgba(245,158,11,0.15)", text: "#fbbf24" },
    emerald: { bg: "rgba(16,185,129,0.15)", text: "#34d399" },
    rose: { bg: "rgba(244,63,94,0.15)", text: "#fb7185" },
    sky: { bg: "rgba(56,189,248,0.15)", text: "#7dd3fc" },
    gray: { bg: "rgba(100,116,139,0.12)", text: "#94a3b8" },
    critical: { bg: "rgba(239,68,68,0.15)", text: "#f87171" },
    high: { bg: "rgba(249,115,22,0.15)", text: "#fb923c" },
    moderate: { bg: "rgba(234,179,8,0.15)", text: "#facc15" },
  };
  const c = colors[color] || colors.primary;
  const pad = size === "xs" ? "2px 7px" : "3px 10px";
  const fs = size === "xs" ? "11px" : "12px";
  return (
    <span style={{ display:"inline-block", padding:pad, borderRadius:"999px", background:c.bg, color:c.text, fontSize:fs, fontWeight:600, letterSpacing:"0.02em", lineHeight:1.5 }}>
      {children}
    </span>
  );
};

// ── Main App ───────────────────────────────────────────────────────

export default function CounterpartClean() {
  // Navigation & Views
  const [view, setView] = useState("overview");

  // Case Data (user-defined)
  const [caseTitle, setCaseTitle] = useState("");
  const [caseDescription, setCaseDescription] = useState("");

  // Context sections (flexible, user-named)
  const [contextSections, setContextSections] = useState([]);
  const [newSectionName, setNewSectionName] = useState("");
  const [newSectionText, setNewSectionText] = useState("");

  // Characters (user-defined)
  const [characters, setCharacters] = useState([]);
  const [editingCharId, setEditingCharId] = useState(null);
  const [charForm, setCharForm] = useState({
    name: "", role: "", personality: "", relationship: "", communication: "", motivations: "", vulnerabilities: ""
  });

  // Phases (user-defined)
  const [phases, setPhases] = useState([]);
  const [editingPhaseId, setEditingPhaseId] = useState(null);
  const [phaseForm, setPhaseForm] = useState({
    title: "", date: "", character: "", setting: "", objective: "", userGoal: "", opening: "", hints: [""]
  });

  // Simulation State
  const [selectedPhase, setSelectedPhase] = useState(null);
  const [simMode, setSimMode] = useState("practice");
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState("");
  const [corrections, setCorrections] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [correctionText, setCorrectionText] = useState("");
  const [correctionTarget, setCorrectionTarget] = useState("general");
  const [showCorrectionPanel, setShowCorrectionPanel] = useState(false);
  const [analysisVisible, setAnalysisVisible] = useState(false);
  const [currentAnalysis, setCurrentAnalysis] = useState(null);
  const [currentFeedback, setCurrentFeedback] = useState(null);
  const [feedbackVisible, setFeedbackVisible] = useState(false);
  const [tutorialResponse, setTutorialResponse] = useState(null);
  const [showHints, setShowHints] = useState(false);

  // API & Loading
  const [apiKey, setApiKey] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [dragOver, setDragOver] = useState(false);

  // Refs
  const chatEndRef = useRef(null);
  const inputRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // ── Context Management ──────────────────────────────────────────

  const addContextSection = () => {
    if (!newSectionName.trim()) return;
    const section = {
      id: `ctx-${Date.now()}`,
      name: newSectionName.trim(),
      content: newSectionText.trim(),
      source: "Manual entry",
      created: new Date().toISOString()
    };
    setContextSections(prev => [section, ...prev]);
    setNewSectionName("");
    setNewSectionText("");
  };

  const deleteContextSection = (id) => {
    setContextSections(prev => prev.filter(s => s.id !== id));
  };

  const handleFileUpload = async (e) => {
    const files = e.target.files;
    if (!files) return;

    for (let file of files) {
      try {
        let content = "";
        const ext = file.name.split(".").pop().toLowerCase();

        if (ext === "txt" || ext === "json" || ext === "csv") {
          content = await file.text();
        } else if (ext === "docx") {
          const arrayBuffer = await file.arrayBuffer();
          const result = await mammoth.extractRawText({ arrayBuffer });
          content = result.value;
        } else if (ext === "pdf") {
          content = "[PDF uploaded] Please paste text content into the text area below.";
        } else {
          alert("Unsupported file type. Use .txt, .json, .csv, .docx, or .pdf");
          continue;
        }

        const section = {
          id: `ctx-${Date.now()}`,
          name: file.name,
          content: content,
          source: `File: ${file.name}`,
          created: new Date().toISOString()
        };
        setContextSections(prev => [section, ...prev]);
      } catch (err) {
        alert(`Error reading ${file.name}: ${err.message}`);
      }
    }
    e.target.value = "";
  };

  // ── Character Management ────────────────────────────────────────

  const startEditCharacter = (char) => {
    setEditingCharId(char.id);
    setCharForm({ ...char });
  };

  const saveCharacter = () => {
    if (!charForm.name.trim()) return;
    if (editingCharId) {
      setCharacters(prev => prev.map(c => c.id === editingCharId ? { ...charForm, id: editingCharId } : c));
      setEditingCharId(null);
    } else {
      setCharacters(prev => [...prev, { ...charForm, id: `char-${Date.now()}` }]);
    }
    setCharForm({ name: "", role: "", personality: "", relationship: "", communication: "", motivations: "", vulnerabilities: "" });
  };

  const deleteCharacter = (id) => {
    setCharacters(prev => prev.filter(c => c.id !== id));
  };

  // ── Phase Management ────────────────────────────────────────────

  const startEditPhase = (phase) => {
    setEditingPhaseId(phase.id);
    setPhaseForm({ ...phase });
  };

  const savePhase = () => {
    if (!phaseForm.title.trim() || !phaseForm.character) return;
    if (editingPhaseId) {
      setPhases(prev => prev.map(p => p.id === editingPhaseId ? { ...phaseForm, id: editingPhaseId, order: phaseForm.order || phases.length } : p));
      setEditingPhaseId(null);
    } else {
      setPhases(prev => [...prev, { ...phaseForm, id: `phase-${Date.now()}`, order: prev.length + 1 }]);
    }
    setPhaseForm({ title: "", date: "", character: "", setting: "", objective: "", userGoal: "", opening: "", hints: [""] });
  };

  const deletePhase = (id) => {
    setPhases(prev => prev.filter(p => p.id !== id));
  };

  const updatePhaseHints = (idx, value) => {
    const newHints = [...phaseForm.hints];
    newHints[idx] = value;
    setPhaseForm({ ...phaseForm, hints: newHints });
  };

  // ── AI Simulation Engine ────────────────────────────────────────

  const getCharacterProfile = (charId) => {
    return characters.find(c => c.id === charId) || {};
  };

  const getContextSummary = () => {
    return contextSections.map(s => `[${s.name}]\n${s.content}`).join("\n\n");
  };

  const extractJSON = (raw) => {
    try { return JSON.parse(raw.trim()); } catch {}
    let s = raw.replace(/```(?:json)?\s*/gi, "").replace(/```\s*/g, "").trim();
    try { return JSON.parse(s); } catch {}
    const start = raw.indexOf("{");
    const end = raw.lastIndexOf("}");
    if (start !== -1 && end > start) {
      try { return JSON.parse(raw.slice(start, end + 1)); } catch {}
    }
    return null;
  };

  const callClaude = useCallback(async (systemPrompt, msgs, maxTokens = 1024) => {
    if (!apiKey) throw new Error("NO_KEY");
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
        "anthropic-dangerous-direct-browser-access": "true"
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: maxTokens,
        system: systemPrompt,
        messages: msgs
      })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error?.message || `API error ${res.status}`);
    }
    const data = await res.json();
    return data.content?.[0]?.text || "";
  }, [apiKey]);

  const buildCharacterSystemPrompt = useCallback((phase) => {
    const char = getCharacterProfile(phase.character);
    const contextSummary = getContextSummary();
    const relevantCorrections = corrections.filter(c => c.target === phase.character || c.target === "general");

    return `You are ${char.name}, in a realistic negotiation simulation. You must stay fully in character at all times. Never break character, never acknowledge you are an AI.

WHO YOU ARE:
- Name: ${char.name}
- Role: ${char.role}
- Personality: ${char.personality}
- Relationship to the user: ${char.relationship || "Professional"}
- Communication style: ${char.communication || "Direct and clear"}
- Motivations: ${char.motivations || "To reach an agreement"}
- Vulnerabilities: ${char.vulnerabilities || "None disclosed"}

CURRENT PHASE: "${phase.title}" (${phase.date || "No date"})
Setting: ${phase.setting || "A negotiation meeting"}
Your objective in this conversation: ${phase.objective || "To negotiate effectively"}

CONTEXT YOU KNOW:
${contextSummary || "No specific context provided yet. Use your general knowledge."}

${relevantCorrections.length > 0 ? `CALIBRATION CORRECTIONS (the user has told you these things are important for accuracy):
${relevantCorrections.map(c => `- ${c.text}`).join("\n")}
` : ""}

RULES:
- Respond as ${char.name} would actually speak — natural, human, with their specific verbal patterns and emotional state for this phase.
- Keep responses to 2-5 sentences. This is a conversation, not a speech.
- React to what the user actually says. Show emotion. Be human.
- You have your own agenda based on your objective. Pursue it. Push back when it serves your interests. Concede when the logic is overwhelming.
- Never be generic. Ground everything in the specific facts provided.
- If the conversation evolves, evolve with it — escalate, de-escalate, pivot, or reveal new information based on how it's flowing.`;
  }, [characters, contextSections, corrections]);

  const buildAnalysisSystemPrompt = useCallback((phase) => {
    return `You are an elite negotiation coach analyzing a practice simulation. You have deep expertise in Harvard PON methodology, Chris Voss tactical empathy, and game theory applied to business negotiations.

PHASE: "${phase.title}" (${phase.date || "No date"})
Setting: ${phase.setting || "A negotiation meeting"}
User's goal: ${phase.userGoal || "To negotiate effectively"}

KEY METHODOLOGY:
${KNOWLEDGE_BASE.central_finding}
Pillars: Structure (${KNOWLEDGE_BASE.pillars.structure}), Psychology (${KNOWLEDGE_BASE.pillars.psychology}), Context (${KNOWLEDGE_BASE.pillars.context})
Game Theory: ${KNOWLEDGE_BASE.game_theory}
Voss Principle: "${KNOWLEDGE_BASE.voss_principle}"

Analyze the FULL conversation. Respond ONLY with valid JSON in exactly this structure (no markdown, no code fences):
{
  "rating": "Excellent|Good|Adequate|Risky|Dangerous",
  "whatWorked": ["specific thing 1", "specific thing 2"],
  "signalsSent": ["signal 1", "signal 2"],
  "counterpartTakeaway": "What the counterpart is now thinking/feeling after this exchange",
  "strategicAssessment": "Overall assessment of where the negotiation stands",
  "recommendation": "Specific, actionable next-step advice",
  "knowledgeBaseInsight": "One relevant principle from the methodology, applied specifically to what happened"
}

Be specific to what was actually said. Don't give generic advice — ground everything in this conversation, this phase, these stakes.`;
  }, []);

  const buildTutorialSystemPrompt = useCallback((phase) => {
    return `You are an elite negotiation strategist coaching the user through a critical negotiation simulation. Your job is to craft the OPTIMAL response the user should give at this point in the conversation.

PHASE: "${phase.title}" (${phase.date || "No date"})
Setting: ${phase.setting || "A negotiation meeting"}
Character the user is facing: ${getCharacterProfile(phase.character)?.name || "Counterpart"}
User's goal: ${phase.userGoal || "To negotiate effectively"}

KEY METHODOLOGY:
${KNOWLEDGE_BASE.central_finding}
Game Theory: ${KNOWLEDGE_BASE.game_theory}
Voss: "${KNOWLEDGE_BASE.voss_principle}"

Respond ONLY with valid JSON (no markdown, no code fences):
{
  "words": "The exact words the user should say — written in their natural voice, not academic language. This should sound like a real person in a real conversation.",
  "reasoning": "Strategic reasoning explaining WHY these specific words, targeting these psychological pressure points. Reference the methodology.",
  "watchFor": "What the counterpart is likely to do next, and how the user should prepare for it."
}

The response should be brilliant but natural. Not a speech — a real human talking to someone they have a complex relationship with.`;
  }, [characters]);

  const generateResponseAI = useCallback(async (phase, userMessage, history) => {
    const systemPrompt = buildCharacterSystemPrompt(phase);
    const msgs = history.map(m => ({
      role: m.role === "user" ? "user" : "assistant",
      content: m.content
    }));
    return await callClaude(systemPrompt, msgs, 512);
  }, [buildCharacterSystemPrompt, callClaude]);

  const generateAnalysisAI = useCallback(async (phase, messageHistory) => {
    const systemPrompt = buildAnalysisSystemPrompt(phase);
    const charName = getCharacterProfile(phase.character)?.name || "Counterpart";
    const conversationText = messageHistory.map(m =>
      `${m.role === "user" ? "USER" : charName.toUpperCase()}: ${m.content}`
    ).join("\n\n");
    const msgs = [{ role: "user", content: `Analyze this negotiation conversation:\n\n${conversationText}` }];
    const raw = await callClaude(systemPrompt, msgs, 2048);
    const parsed = extractJSON(raw);
    if (parsed) return parsed;
    return {
        rating: "Good",
        whatWorked: ["Analysis parsing failed — review conversation manually"],
        signalsSent: [],
        counterpartTakeaway: raw.slice(0, 300),
        strategicAssessment: "Unable to parse structured analysis.",
        recommendation: "Re-run analysis.",
        knowledgeBaseInsight: ""
      };
  }, [buildAnalysisSystemPrompt, callClaude, characters]);

  const generateTutorialAI = useCallback(async (phase, messageHistory) => {
    const systemPrompt = buildTutorialSystemPrompt(phase);
    const charName = getCharacterProfile(phase.character)?.name || "Counterpart";
    const conversationText = messageHistory.map(m =>
      `${m.role === "user" ? "USER" : charName.toUpperCase()}: ${m.content}`
    ).join("\n\n");
    const msgs = [{ role: "user", content: `Given this conversation so far, what should the user say next?\n\n${conversationText}` }];
    const raw = await callClaude(systemPrompt, msgs, 2048);
    const parsed = extractJSON(raw);
    if (parsed) return parsed;
    return {
      words: raw.slice(0, 500),
      reasoning: "Response was not structured. The suggested words above are extracted from the raw output.",
      watchFor: "Re-run tutorial generation for structured output."
    };
  }, [buildTutorialSystemPrompt, callClaude, characters]);

  const buildFeedbackSystemPrompt = useCallback((phase) => {
    const char = getCharacterProfile(phase.character);
    const contextBlockText = contextSections.map(s => `${s.name}:\n${s.content}`).join("\n\n");
    return `You are a senior negotiation analyst producing a neutral situation report on a negotiation in progress. You assess BOTH parties objectively — strengths, weaknesses, tactical errors, and leverage — then project the probable outcome if the conversation stopped here.

NEGOTIATION: "${phase.title}" (${phase.date || "ongoing"})
Setting: ${phase.setting || "Not specified"}

PARTY A — ${char.name || "Counterpart"} (${char.role || "Unknown role"}):
Personality: ${char.personality || "Not specified"}
Objective this phase: ${phase.objective || "Not specified"}
Motivations: ${char.motivations || "Not specified"}
Vulnerabilities: ${char.vulnerabilities || "Not specified"}

PARTY B — You (Negotiator):
Objective this phase: ${phase.userGoal || "Not specified"}

CONTEXT:
${contextBlockText || "No additional context provided."}

METHODOLOGY:
${KNOWLEDGE_BASE.central_finding}
Game Theory: ${KNOWLEDGE_BASE.game_theory}

Analyze the FULL conversation. Respond ONLY with valid JSON (no markdown, no code fences):
{
  "counterpartAssessment": {
    "performance": "How effectively ${char.name || 'counterpart'} is pursuing their objective — specific references to what they said",
    "tacticalMoves": ["specific move 1", "specific move 2"],
    "mistakes": ["mistake or missed opportunity 1"],
    "leveragePosition": "Strong/Moderate/Weak — explain why"
  },
  "userAssessment": {
    "performance": "How effectively You are pursuing your objective — specific references",
    "tacticalMoves": ["specific move 1", "specific move 2"],
    "mistakes": ["mistake or missed opportunity 1"],
    "leveragePosition": "Strong/Moderate/Weak — explain why"
  },
  "powerBalance": "Who currently holds the advantage and why. Reference specific moments in the conversation that shifted the balance.",
  "probableOutcome": "If this negotiation stopped right here — what is the most likely result? What deal terms would each side walk away expecting? What risks remain unresolved?",
  "criticalMoment": "The single most consequential exchange in this conversation — what happened and why it mattered."
}

Be brutally honest. No flattery. Ground every assessment in what was actually said.`;
  }, [contextSections]);

  const generateFeedbackAI = useCallback(async (phase, messageHistory) => {
    const systemPrompt = buildFeedbackSystemPrompt(phase);
    const charName = getCharacterProfile(phase.character)?.name || "Counterpart";
    const conversationText = messageHistory.map(m =>
      `${m.role === "user" ? "YOU" : charName.toUpperCase()}: ${m.content}`
    ).join("\n\n");
    const msgs = [{ role: "user", content: `Produce a situation report on this negotiation:\n\n${conversationText}` }];
    const raw = await callClaude(systemPrompt, msgs, 2500);
    const parsed = extractJSON(raw);
    if (parsed) return parsed;
    return {
      counterpartAssessment: { performance: raw.slice(0, 300), tacticalMoves: [], mistakes: [], leveragePosition: "Unable to parse" },
      userAssessment: { performance: "Re-run feedback for structured output.", tacticalMoves: [], mistakes: [], leveragePosition: "Unable to parse" },
      powerBalance: "",
      probableOutcome: "",
      criticalMoment: ""
    };
  }, [buildFeedbackSystemPrompt, callClaude]);

  const requestFeedback = async () => {
    if (messages.filter(m => m.role === "user").length < 1 || isLoading) return;
    if (!apiKey) { setShowSettings(true); return; }
    setIsLoading(true);
    try {
      const feedback = await generateFeedbackAI(selectedPhase, messages);
      setCurrentFeedback(feedback);
      setFeedbackVisible(true);
    } catch (err) {
      if (err.message === "NO_KEY") setShowSettings(true);
    } finally {
      setIsLoading(false);
    }
  };

  // ── Handlers ───────────────────────────────────────────────────

  const startSimulation = (phase, mode) => {
    setSelectedPhase(phase);
    setSimMode(mode);
    setMessages([{ role: "counterpart", content: phase.opening || "Hello, how can I help you?", timestamp: new Date().toISOString() }]);
    setAnalysisVisible(false);
    setCurrentAnalysis(null);
    setFeedbackVisible(false);
    setCurrentFeedback(null);
    setTutorialResponse(null);
    setView("simulate");
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  const sendMessage = async () => {
    if (!inputText.trim() || !selectedPhase || isLoading) return;
    if (!apiKey) { setShowSettings(true); return; }
    const userMsg = { role: "user", content: inputText.trim(), timestamp: new Date().toISOString() };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInputText("");
    setTutorialResponse(null);
    setIsLoading(true);

    try {
      const response = await generateResponseAI(selectedPhase, inputText, newMessages);
      const counterpartMsg = { role: "counterpart", content: response, timestamp: new Date().toISOString() };
      const updatedMessages = [...newMessages, counterpartMsg];
      setMessages(updatedMessages);
    } catch (err) {
      if (err.message === "NO_KEY") { setShowSettings(true); }
      else {
        const errMsg = { role: "counterpart", content: `[Engine error: ${err.message}. Check your API key in settings.]`, timestamp: new Date().toISOString() };
        setMessages([...newMessages, errMsg]);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const requestAnalysis = async () => {
    if (messages.filter(m => m.role === "user").length < 1 || isLoading) return;
    if (!apiKey) { setShowSettings(true); return; }
    setIsLoading(true);
    try {
      const analysis = await generateAnalysisAI(selectedPhase, messages);
      setCurrentAnalysis(analysis);
      setAnalysisVisible(true);
    } catch (err) {
      if (err.message === "NO_KEY") setShowSettings(true);
    } finally {
      setIsLoading(false);
    }
  };

  const requestTutorial = async () => {
    if (isLoading) return;
    if (!apiKey) { setShowSettings(true); return; }
    setIsLoading(true);
    try {
      const tutorial = await generateTutorialAI(selectedPhase, messages);
      setTutorialResponse(tutorial);
    } catch (err) {
      if (err.message === "NO_KEY") setShowSettings(true);
    } finally {
      setIsLoading(false);
    }
  };

  const saveSession = () => {
    const session = {
      id: `session-${Date.now()}`,
      phaseId: selectedPhase.id,
      phaseTitle: selectedPhase.title,
      mode: simMode,
      timestamp: new Date().toISOString(),
      messages: [...messages],
      analysis: currentAnalysis,
      turnCount: messages.filter(m => m.role === "user").length
    };
    setSessions(prev => [session, ...prev]);
  };

  const resetSimulation = () => {
    if (selectedPhase) {
      setMessages([{ role: "counterpart", content: selectedPhase.opening || "Hello, how can I help you?", timestamp: new Date().toISOString() }]);
      setAnalysisVisible(false);
      setCurrentAnalysis(null);
      setFeedbackVisible(false);
      setCurrentFeedback(null);
      setTutorialResponse(null);
    }
  };

  const addCorrection = () => {
    if (!correctionText.trim()) return;
    const correction = {
      id: `corr-${Date.now()}`,
      target: correctionTarget,
      text: correctionText.trim(),
      created: new Date().toISOString(),
      phaseId: selectedPhase?.id || null
    };
    setCorrections(prev => [...prev, correction]);
    setCorrectionText("");
    setShowCorrectionPanel(false);
  };

  const deleteCorrection = (id) => {
    setCorrections(prev => prev.filter(c => c.id !== id));
  };

  const ratingColor = (rating) => {
    const map = { Excellent: "#10b981", Good: "#38bdf8", Adequate: "#f59e0b", Risky: "#f97316", Dangerous: "#ef4444" };
    return map[rating] || "#8892a8";
  };

  // ═══════════════════════════════════════════════════════════════
  // RENDER
  // ═══════════════════════════════════════════════════════════════

  const navItems = [
    { id: "overview", label: "Case", icon: "◈" },
    { id: "context", label: "Context", icon: "◫" },
    { id: "characters", label: "Characters", icon: "◉" },
    { id: "phases", label: "Phases", icon: "▦" },
    { id: "simulate", label: "Simulate", icon: "▶" },
    { id: "history", label: "History", icon: "◷" },
    { id: "calibrate", label: "Calibrate", icon: "◎" },
  ];

  const hasData = caseTitle.trim() && contextSections.length > 0 && characters.length > 0 && phases.length > 0;

  return (
    <div style={{ display:"flex", height:"100vh", background:"var(--color-bg)", fontFamily:"var(--font-body)" }}>
      <style>{cssVars}</style>

      {/* ── Sidebar ─────────────────────────────────────────── */}
      <nav style={{ width:220, minWidth:220, background:"var(--color-surface)", borderRight:"1px solid var(--color-border)", display:"flex", flexDirection:"column", padding:"20px 0" }}>
        <div style={{ padding:"0 20px 24px", borderBottom:"1px solid var(--color-border)" }}>
          <div style={{ display:"flex", alignItems:"center", gap:10 }}>
            <div style={{ width:32, height:32, borderRadius:8, background:"linear-gradient(135deg, #6366f1, #8b5cf6)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:16, fontWeight:700, color:"#fff" }}>C</div>
            <div>
              <div style={{ fontSize:15, fontWeight:700, letterSpacing:"-0.02em", color:"var(--color-text)" }}>Counterpart</div>
              <div style={{ fontSize:11, color:"var(--color-text-muted)", fontFamily:"var(--font-mono)" }}>v2.0</div>
            </div>
          </div>
        </div>

        <div style={{ flex:1, padding:"12px 8px", display:"flex", flexDirection:"column", gap:2 }}>
          {navItems.map(item => (
            <button key={item.id} onClick={() => setView(item.id)} style={{
              display:"flex", alignItems:"center", gap:10, padding:"10px 12px",
              border:"none", borderRadius:"var(--radius-sm)", cursor:"pointer",
              background: view === item.id ? "var(--color-primary-glow)" : "transparent",
              color: view === item.id ? "#818cf8" : "var(--color-text-secondary)",
              fontSize:14, fontWeight: view === item.id ? 600 : 400,
              fontFamily:"var(--font-body)", textAlign:"left",
              transition:"var(--transition)", width:"100%"
            }}>
              <span style={{ fontSize:16, width:20, textAlign:"center" }}>{item.icon}</span>
              {item.label}
              {item.id === "calibrate" && corrections.length > 0 && (
                <span style={{ marginLeft:"auto", background:"var(--color-accent-rose)", color:"#fff", fontSize:10, fontWeight:700, borderRadius:"50%", width:18, height:18, display:"flex", alignItems:"center", justifyContent:"center" }}>{corrections.length}</span>
              )}
            </button>
          ))}
        </div>

        <div style={{ padding:"12px 12px 8px", borderTop:"1px solid var(--color-border)", display:"flex", flexDirection:"column", gap:6 }}>
          <button onClick={() => setShowCorrectionPanel(true)} style={{
            width:"100%", padding:"10px", border:"1px dashed var(--color-border-light)",
            borderRadius:"var(--radius-sm)", background:"transparent",
            color:"var(--color-text-secondary)", fontSize:13, cursor:"pointer",
            fontFamily:"var(--font-body)", transition:"var(--transition)",
            display:"flex", alignItems:"center", gap:8, justifyContent:"center"
          }}>
            <span>◎</span> Add Correction
          </button>
          <button onClick={() => { setApiKeyInput(apiKey); setShowSettings(true); }} style={{
            width:"100%", padding:"10px", border:"1px solid var(--color-border)",
            borderRadius:"var(--radius-sm)", background: apiKey ? "rgba(16,185,129,0.08)" : "rgba(239,68,68,0.08)",
            color: apiKey ? "var(--color-accent-emerald)" : "var(--color-accent-rose)", fontSize:13, cursor:"pointer",
            fontFamily:"var(--font-body)", transition:"var(--transition)",
            display:"flex", alignItems:"center", gap:8, justifyContent:"center"
          }}>
            <span>{apiKey ? "✓" : "⚡"}</span> {apiKey ? "API Connected" : "Connect API"}
          </button>
        </div>
      </nav>

      {/* ── Main Content ────────────────────────────────────── */}
      <main style={{ flex:1, overflow:"auto", position:"relative" }}>

        {/* ── OVERVIEW VIEW ──────────────────────────────── */}
        {view === "overview" && (
          <div style={{ maxWidth:960, margin:"0 auto", padding:"40px 32px" }}>
            {!hasData ? (
              <div style={{ textAlign:"center", paddingTop:60 }}>
                <div style={{ fontSize:48, opacity:0.1, marginBottom:20 }}>◈</div>
                <h1 style={{ fontSize:32, fontWeight:700, letterSpacing:"-0.03em", marginBottom:12 }}>Welcome to Counterpart</h1>
                <p style={{ fontSize:15, color:"var(--color-text-secondary)", maxWidth:540, margin:"0 auto", lineHeight:1.7, marginBottom:32 }}>
                  Create a custom negotiation simulation. Start by adding context about your negotiation, then define the characters and phases.
                </p>
                <div style={{ display:"flex", gap:12, justifyContent:"center" }}>
                  <button onClick={() => setView("context")} style={{
                    padding:"12px 24px", border:"none", borderRadius:"var(--radius-md)",
                    background:"var(--color-primary)", color:"#fff", fontSize:14, fontWeight:600,
                    cursor:"pointer", fontFamily:"var(--font-body)"
                  }}>1. Add Context</button>
                  <button onClick={() => setView("characters")} style={{
                    padding:"12px 24px", border:"1px solid var(--color-border-light)", borderRadius:"var(--radius-md)",
                    background:"transparent", color:"var(--color-text-secondary)", fontSize:14, fontWeight:600,
                    cursor:"pointer", fontFamily:"var(--font-body)"
                  }}>2. Define Characters</button>
                  <button onClick={() => setView("phases")} style={{
                    padding:"12px 24px", border:"1px solid var(--color-border-light)", borderRadius:"var(--radius-md)",
                    background:"transparent", color:"var(--color-text-secondary)", fontSize:14, fontWeight:600,
                    cursor:"pointer", fontFamily:"var(--font-body)"
                  }}>3. Create Phases</button>
                </div>
              </div>
            ) : (
              <div>
                <div style={{ marginBottom:40 }}>
                  <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom:8 }}>
                    <Badge color="emerald">Active Case</Badge>
                    <span style={{ fontSize:12, color:"var(--color-text-muted)", fontFamily:"var(--font-mono)" }}>Ready to simulate</span>
                  </div>
                  <h1 style={{ fontSize:32, fontWeight:700, letterSpacing:"-0.03em", lineHeight:1.2, marginBottom:8 }}>{caseTitle}</h1>
                  <p style={{ fontSize:15, color:"var(--color-text-secondary)", maxWidth:640 }}>{caseDescription}</p>
                </div>

                <div style={{ display:"grid", gridTemplateColumns:"repeat(4, 1fr)", gap:16, marginBottom:40 }}>
                  {[
                    { label: "Phases Defined", value: phases.length, color: "var(--color-primary)" },
                    { label: "Characters", value: characters.length, color: "var(--color-accent-sky)" },
                    { label: "Context Sections", value: contextSections.length, color: "var(--color-accent-emerald)" },
                    { label: "Simulations Run", value: sessions.length, color: "var(--color-accent-amber)" },
                  ].map((s, i) => (
                    <div key={i} style={{ background:"var(--color-surface)", border:"1px solid var(--color-border)", borderRadius:"var(--radius-lg)", padding:24 }}>
                      <div style={{ fontSize:28, fontWeight:700, color:s.color, fontFamily:"var(--font-mono)" }}>{s.value}</div>
                      <div style={{ fontSize:13, color:"var(--color-text-secondary)", marginTop:4 }}>{s.label}</div>
                    </div>
                  ))}
                </div>

                <div style={{ background:"var(--color-surface)", border:"1px solid var(--color-border)", borderRadius:"var(--radius-lg)", padding:24 }}>
                  <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:12 }}>
                    <span style={{ fontSize:14 }}>◈</span>
                    <h3 style={{ fontSize:14, fontWeight:600, color:"var(--color-accent-amber)" }}>Methodology Insight</h3>
                  </div>
                  <p style={{ fontSize:14, color:"var(--color-text-secondary)", lineHeight:1.7, fontStyle:"italic" }}>
                    "{KNOWLEDGE_BASE.central_finding}"
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── CONTEXT VIEW ───────────────────────────────── */}
        {view === "context" && (
          <div style={{ maxWidth:960, margin:"0 auto", padding:"40px 32px" }}>
            <h1 style={{ fontSize:26, fontWeight:700, letterSpacing:"-0.02em", marginBottom:8 }}>Negotiation Context</h1>
            <p style={{ fontSize:14, color:"var(--color-text-secondary)", marginBottom:24 }}>Upload documents or type/paste context sections</p>

            {/* Case Info */}
            <div style={{ background:"var(--color-surface)", border:"1px solid var(--color-border)", borderRadius:"var(--radius-lg)", padding:24, marginBottom:28 }}>
              <h3 style={{ fontSize:15, fontWeight:600, marginBottom:16 }}>Case Information</h3>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16 }}>
                <input
                  type="text"
                  placeholder="Case title (e.g. 'Exit Negotiation')"
                  value={caseTitle}
                  onChange={e => setCaseTitle(e.target.value)}
                  style={{
                    padding:"10px 12px", border:"1px solid var(--color-border-light)", borderRadius:"var(--radius-sm)",
                    background:"var(--color-bg)", color:"var(--color-text)", fontSize:13, fontFamily:"var(--font-body)",
                    outline:"none"
                  }}
                />
                <input
                  type="text"
                  placeholder="Brief description"
                  value={caseDescription}
                  onChange={e => setCaseDescription(e.target.value)}
                  style={{
                    padding:"10px 12px", border:"1px solid var(--color-border-light)", borderRadius:"var(--radius-sm)",
                    background:"var(--color-bg)", color:"var(--color-text)", fontSize:13, fontFamily:"var(--font-body)",
                    outline:"none"
                  }}
                />
              </div>
            </div>

            {/* Upload Area */}
            <div
              style={{ background: dragOver ? "rgba(99,102,241,0.12)" : "rgba(99,102,241,0.05)", border: `2px dashed ${dragOver ? "var(--color-primary)" : "var(--color-border-light)"}`, borderRadius:"var(--radius-lg)", padding:32, marginBottom:28, textAlign:"center", cursor:"pointer", transition:"var(--transition)" }}
              onClick={() => fileInputRef.current?.click()}
              onDragOver={e => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={e => {
                e.preventDefault();
                setDragOver(false);
                if (e.dataTransfer.files?.length) {
                  handleFileUpload({ target: { files: e.dataTransfer.files, value: "" } });
                }
              }}
            >
              <div style={{ fontSize:24, opacity: dragOver ? 0.7 : 0.3, marginBottom:8 }}>{dragOver ? "⬇" : "◫"}</div>
              <p style={{ fontSize:14, color: dragOver ? "var(--color-primary)" : "var(--color-text-secondary)", marginBottom:4 }}>{dragOver ? "Drop files here" : "Drag and drop files or click to browse"}</p>
              <p style={{ fontSize:12, color:"var(--color-text-muted)" }}>Supports: .txt, .json, .csv, .docx, .pdf</p>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".txt,.json,.csv,.docx,.pdf"
                onChange={handleFileUpload}
                style={{ display:"none" }}
              />
            </div>

            {/* Manual Entry */}
            <div style={{ background:"var(--color-surface)", border:"1px solid var(--color-border)", borderRadius:"var(--radius-lg)", padding:24, marginBottom:24 }}>
              <h3 style={{ fontSize:15, fontWeight:600, marginBottom:16 }}>Add Context Section</h3>
              <input
                type="text"
                placeholder="Section name (e.g. 'Contractual', 'People', 'Market')"
                value={newSectionName}
                onChange={e => setNewSectionName(e.target.value)}
                style={{
                  width:"100%", padding:"10px 12px", border:"1px solid var(--color-border-light)", borderRadius:"var(--radius-sm)",
                  background:"var(--color-bg)", color:"var(--color-text)", fontSize:13, fontFamily:"var(--font-body)",
                  outline:"none", marginBottom:12
                }}
              />
              <textarea
                placeholder="Paste context text..."
                value={newSectionText}
                onChange={e => setNewSectionText(e.target.value)}
                rows={4}
                style={{
                  width:"100%", padding:"10px 12px", border:"1px solid var(--color-border-light)", borderRadius:"var(--radius-sm)",
                  background:"var(--color-bg)", color:"var(--color-text)", fontSize:13, fontFamily:"var(--font-body)",
                  outline:"none", resize:"none", marginBottom:12
                }}
              />
              <button onClick={addContextSection} style={{
                padding:"10px 16px", border:"none", borderRadius:"var(--radius-sm)",
                background:"var(--color-primary)", color:"#fff", fontSize:13, fontWeight:600,
                cursor:"pointer", fontFamily:"var(--font-body)"
              }}>Add Section</button>
            </div>

            {/* Context Sections */}
            {contextSections.length > 0 && (
              <div>
                <h3 style={{ fontSize:15, fontWeight:600, marginBottom:16 }}>Context Sections ({contextSections.length})</h3>
                <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
                  {contextSections.map(section => (
                    <div key={section.id} style={{ background:"var(--color-surface)", border:"1px solid var(--color-border)", borderRadius:"var(--radius-lg)", padding:16 }}>
                      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:8 }}>
                        <div>
                          <div style={{ fontSize:14, fontWeight:600, marginBottom:2 }}>{section.name}</div>
                          <div style={{ fontSize:11, color:"var(--color-text-muted)" }}>{section.source}</div>
                        </div>
                        <button onClick={() => deleteContextSection(section.id)} style={{
                          border:"none", background:"transparent", color:"var(--color-accent-rose)", cursor:"pointer", fontSize:16
                        }}>×</button>
                      </div>
                      <div style={{ maxHeight:120, overflow:"auto", background:"var(--color-bg)", padding:8, borderRadius:"var(--radius-sm)", fontSize:12, color:"var(--color-text-secondary)", fontFamily:"var(--font-mono)", lineHeight:1.5 }}>
                        {section.content.split("\n").slice(0, 8).join("\n")}{section.content.split("\n").length > 8 ? "\n..." : ""}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── CHARACTERS VIEW ────────────────────────────── */}
        {view === "characters" && (
          <div style={{ maxWidth:960, margin:"0 auto", padding:"40px 32px" }}>
            <h1 style={{ fontSize:26, fontWeight:700, letterSpacing:"-0.02em", marginBottom:8 }}>Characters</h1>
            <p style={{ fontSize:14, color:"var(--color-text-secondary)", marginBottom:28 }}>Define the counterparts in your negotiation</p>

            {/* Character Form */}
            {editingCharId === null && (
              <div style={{ background:"var(--color-surface)", border:"1px solid var(--color-border)", borderRadius:"var(--radius-lg)", padding:24, marginBottom:28 }}>
                <h3 style={{ fontSize:15, fontWeight:600, marginBottom:16 }}>Add New Character</h3>
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:12 }}>
                  <input
                    type="text"
                    placeholder="Name"
                    value={charForm.name}
                    onChange={e => setCharForm({ ...charForm, name: e.target.value })}
                    style={{
                      padding:"10px 12px", border:"1px solid var(--color-border-light)", borderRadius:"var(--radius-sm)",
                      background:"var(--color-bg)", color:"var(--color-text)", fontSize:13, fontFamily:"var(--font-body)", outline:"none"
                    }}
                  />
                  <input
                    type="text"
                    placeholder="Role"
                    value={charForm.role}
                    onChange={e => setCharForm({ ...charForm, role: e.target.value })}
                    style={{
                      padding:"10px 12px", border:"1px solid var(--color-border-light)", borderRadius:"var(--radius-sm)",
                      background:"var(--color-bg)", color:"var(--color-text)", fontSize:13, fontFamily:"var(--font-body)", outline:"none"
                    }}
                  />
                </div>
                <textarea
                  placeholder="Personality description"
                  value={charForm.personality}
                  onChange={e => setCharForm({ ...charForm, personality: e.target.value })}
                  rows={2}
                  style={{
                    width:"100%", padding:"10px 12px", border:"1px solid var(--color-border-light)", borderRadius:"var(--radius-sm)",
                    background:"var(--color-bg)", color:"var(--color-text)", fontSize:13, fontFamily:"var(--font-body)", outline:"none", resize:"none", marginBottom:12
                  }}
                />
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:12 }}>
                  <textarea
                    placeholder="Relationship to you"
                    value={charForm.relationship}
                    onChange={e => setCharForm({ ...charForm, relationship: e.target.value })}
                    rows={2}
                    style={{
                      padding:"10px 12px", border:"1px solid var(--color-border-light)", borderRadius:"var(--radius-sm)",
                      background:"var(--color-bg)", color:"var(--color-text)", fontSize:13, fontFamily:"var(--font-body)", outline:"none", resize:"none"
                    }}
                  />
                  <textarea
                    placeholder="Communication style"
                    value={charForm.communication}
                    onChange={e => setCharForm({ ...charForm, communication: e.target.value })}
                    rows={2}
                    style={{
                      padding:"10px 12px", border:"1px solid var(--color-border-light)", borderRadius:"var(--radius-sm)",
                      background:"var(--color-bg)", color:"var(--color-text)", fontSize:13, fontFamily:"var(--font-body)", outline:"none", resize:"none"
                    }}
                  />
                </div>
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:16 }}>
                  <textarea
                    placeholder="Motivations"
                    value={charForm.motivations}
                    onChange={e => setCharForm({ ...charForm, motivations: e.target.value })}
                    rows={2}
                    style={{
                      padding:"10px 12px", border:"1px solid var(--color-border-light)", borderRadius:"var(--radius-sm)",
                      background:"var(--color-bg)", color:"var(--color-text)", fontSize:13, fontFamily:"var(--font-body)", outline:"none", resize:"none"
                    }}
                  />
                  <textarea
                    placeholder="Vulnerabilities"
                    value={charForm.vulnerabilities}
                    onChange={e => setCharForm({ ...charForm, vulnerabilities: e.target.value })}
                    rows={2}
                    style={{
                      padding:"10px 12px", border:"1px solid var(--color-border-light)", borderRadius:"var(--radius-sm)",
                      background:"var(--color-bg)", color:"var(--color-text)", fontSize:13, fontFamily:"var(--font-body)", outline:"none", resize:"none"
                    }}
                  />
                </div>
                <button onClick={saveCharacter} style={{
                  padding:"10px 16px", border:"none", borderRadius:"var(--radius-sm)",
                  background:"var(--color-primary)", color:"#fff", fontSize:13, fontWeight:600,
                  cursor:"pointer", fontFamily:"var(--font-body)"
                }}>Save Character</button>
              </div>
            )}

            {/* Characters List */}
            {characters.length > 0 && (
              <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
                {characters.map(char => (
                  <div key={char.id} style={{ background:"var(--color-surface)", border: editingCharId === char.id ? "1px solid var(--color-primary)" : "1px solid var(--color-border)", borderRadius:"var(--radius-lg)", padding:16 }}>
                    {editingCharId === char.id ? (
                      <div>
                        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:12 }}>
                          <input
                            type="text"
                            value={charForm.name}
                            onChange={e => setCharForm({ ...charForm, name: e.target.value })}
                            style={{
                              padding:"10px 12px", border:"1px solid var(--color-border-light)", borderRadius:"var(--radius-sm)",
                              background:"var(--color-bg)", color:"var(--color-text)", fontSize:13, fontFamily:"var(--font-body)", outline:"none"
                            }}
                          />
                          <input
                            type="text"
                            value={charForm.role}
                            onChange={e => setCharForm({ ...charForm, role: e.target.value })}
                            style={{
                              padding:"10px 12px", border:"1px solid var(--color-border-light)", borderRadius:"var(--radius-sm)",
                              background:"var(--color-bg)", color:"var(--color-text)", fontSize:13, fontFamily:"var(--font-body)", outline:"none"
                            }}
                          />
                        </div>
                        <textarea
                          value={charForm.personality}
                          onChange={e => setCharForm({ ...charForm, personality: e.target.value })}
                          rows={2}
                          style={{
                            width:"100%", padding:"10px 12px", border:"1px solid var(--color-border-light)", borderRadius:"var(--radius-sm)",
                            background:"var(--color-bg)", color:"var(--color-text)", fontSize:13, fontFamily:"var(--font-body)", outline:"none", resize:"none", marginBottom:12
                          }}
                        />
                        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:12 }}>
                          <textarea
                            value={charForm.relationship}
                            onChange={e => setCharForm({ ...charForm, relationship: e.target.value })}
                            rows={2}
                            style={{
                              padding:"10px 12px", border:"1px solid var(--color-border-light)", borderRadius:"var(--radius-sm)",
                              background:"var(--color-bg)", color:"var(--color-text)", fontSize:13, fontFamily:"var(--font-body)", outline:"none", resize:"none"
                            }}
                          />
                          <textarea
                            value={charForm.communication}
                            onChange={e => setCharForm({ ...charForm, communication: e.target.value })}
                            rows={2}
                            style={{
                              padding:"10px 12px", border:"1px solid var(--color-border-light)", borderRadius:"var(--radius-sm)",
                              background:"var(--color-bg)", color:"var(--color-text)", fontSize:13, fontFamily:"var(--font-body)", outline:"none", resize:"none"
                            }}
                          />
                        </div>
                        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:12 }}>
                          <textarea
                            value={charForm.motivations}
                            onChange={e => setCharForm({ ...charForm, motivations: e.target.value })}
                            rows={2}
                            style={{
                              padding:"10px 12px", border:"1px solid var(--color-border-light)", borderRadius:"var(--radius-sm)",
                              background:"var(--color-bg)", color:"var(--color-text)", fontSize:13, fontFamily:"var(--font-body)", outline:"none", resize:"none"
                            }}
                          />
                          <textarea
                            value={charForm.vulnerabilities}
                            onChange={e => setCharForm({ ...charForm, vulnerabilities: e.target.value })}
                            rows={2}
                            style={{
                              padding:"10px 12px", border:"1px solid var(--color-border-light)", borderRadius:"var(--radius-sm)",
                              background:"var(--color-bg)", color:"var(--color-text)", fontSize:13, fontFamily:"var(--font-body)", outline:"none", resize:"none"
                            }}
                          />
                        </div>
                        <div style={{ display:"flex", gap:8 }}>
                          <button onClick={saveCharacter} style={{
                            padding:"8px 14px", border:"none", borderRadius:"var(--radius-sm)",
                            background:"var(--color-primary)", color:"#fff", fontSize:12, fontWeight:600,
                            cursor:"pointer", fontFamily:"var(--font-body)"
                          }}>Save</button>
                          <button onClick={() => setEditingCharId(null)} style={{
                            padding:"8px 14px", border:"1px solid var(--color-border-light)", borderRadius:"var(--radius-sm)",
                            background:"transparent", color:"var(--color-text-secondary)", fontSize:12, fontWeight:600,
                            cursor:"pointer", fontFamily:"var(--font-body)"
                          }}>Cancel</button>
                        </div>
                      </div>
                    ) : (
                      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
                        <div style={{ flex:1 }}>
                          <div style={{ fontSize:15, fontWeight:600, marginBottom:4 }}>{char.name}</div>
                          <div style={{ fontSize:12, color:"var(--color-text-secondary)", marginBottom:8 }}>{char.role}</div>
                          <div style={{ fontSize:13, color:"var(--color-text-secondary)", lineHeight:1.5 }}>{char.personality}</div>
                        </div>
                        <div style={{ display:"flex", gap:6 }}>
                          <button onClick={() => startEditCharacter(char)} style={{
                            padding:"6px 12px", border:"1px solid var(--color-border-light)", borderRadius:"var(--radius-sm)",
                            background:"transparent", color:"var(--color-text-secondary)", fontSize:12, cursor:"pointer",
                            fontFamily:"var(--font-body)"
                          }}>Edit</button>
                          <button onClick={() => deleteCharacter(char.id)} style={{
                            padding:"6px 12px", border:"1px solid var(--color-accent-rose)", borderRadius:"var(--radius-sm)",
                            background:"transparent", color:"var(--color-accent-rose)", fontSize:12, cursor:"pointer",
                            fontFamily:"var(--font-body)"
                          }}>Delete</button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── PHASES VIEW ────────────────────────────────── */}
        {view === "phases" && (
          <div style={{ maxWidth:960, margin:"0 auto", padding:"40px 32px" }}>
            <h1 style={{ fontSize:26, fontWeight:700, letterSpacing:"-0.02em", marginBottom:8 }}>Negotiation Phases</h1>
            <p style={{ fontSize:14, color:"var(--color-text-secondary)", marginBottom:28 }}>Define phases of your negotiation</p>

            {/* Phase Form */}
            {editingPhaseId === null && (
              <div style={{ background:"var(--color-surface)", border:"1px solid var(--color-border)", borderRadius:"var(--radius-lg)", padding:24, marginBottom:28 }}>
                <h3 style={{ fontSize:15, fontWeight:600, marginBottom:16 }}>Add New Phase</h3>
                <input
                  type="text"
                  placeholder="Phase title"
                  value={phaseForm.title}
                  onChange={e => setPhaseForm({ ...phaseForm, title: e.target.value })}
                  style={{
                    width:"100%", padding:"10px 12px", border:"1px solid var(--color-border-light)", borderRadius:"var(--radius-sm)",
                    background:"var(--color-bg)", color:"var(--color-text)", fontSize:13, fontFamily:"var(--font-body)", outline:"none", marginBottom:12
                  }}
                />
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:12 }}>
                  <input
                    type="text"
                    placeholder="Date/timeframe"
                    value={phaseForm.date}
                    onChange={e => setPhaseForm({ ...phaseForm, date: e.target.value })}
                    style={{
                      padding:"10px 12px", border:"1px solid var(--color-border-light)", borderRadius:"var(--radius-sm)",
                      background:"var(--color-bg)", color:"var(--color-text)", fontSize:13, fontFamily:"var(--font-body)", outline:"none"
                    }}
                  />
                  <select value={phaseForm.character} onChange={e => setPhaseForm({ ...phaseForm, character: e.target.value })}
                    style={{
                      padding:"10px 12px", border:"1px solid var(--color-border-light)", borderRadius:"var(--radius-sm)",
                      background:"var(--color-bg)", color:"var(--color-text)", fontSize:13, fontFamily:"var(--font-body)", outline:"none"
                    }}>
                    <option value="">Select character</option>
                    {characters.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <textarea
                  placeholder="Setting / scenario description"
                  value={phaseForm.setting}
                  onChange={e => setPhaseForm({ ...phaseForm, setting: e.target.value })}
                  rows={2}
                  style={{
                    width:"100%", padding:"10px 12px", border:"1px solid var(--color-border-light)", borderRadius:"var(--radius-sm)",
                    background:"var(--color-bg)", color:"var(--color-text)", fontSize:13, fontFamily:"var(--font-body)", outline:"none", resize:"none", marginBottom:12
                  }}
                />
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:12 }}>
                  <textarea
                    placeholder="Character's objective"
                    value={phaseForm.objective}
                    onChange={e => setPhaseForm({ ...phaseForm, objective: e.target.value })}
                    rows={2}
                    style={{
                      padding:"10px 12px", border:"1px solid var(--color-border-light)", borderRadius:"var(--radius-sm)",
                      background:"var(--color-bg)", color:"var(--color-text)", fontSize:13, fontFamily:"var(--font-body)", outline:"none", resize:"none"
                    }}
                  />
                  <textarea
                    placeholder="Your goal in this phase"
                    value={phaseForm.userGoal}
                    onChange={e => setPhaseForm({ ...phaseForm, userGoal: e.target.value })}
                    rows={2}
                    style={{
                      padding:"10px 12px", border:"1px solid var(--color-border-light)", borderRadius:"var(--radius-sm)",
                      background:"var(--color-bg)", color:"var(--color-text)", fontSize:13, fontFamily:"var(--font-body)", outline:"none", resize:"none"
                    }}
                  />
                </div>
                <textarea
                  placeholder="Opening line (what the character says first)"
                  value={phaseForm.opening}
                  onChange={e => setPhaseForm({ ...phaseForm, opening: e.target.value })}
                  rows={2}
                  style={{
                    width:"100%", padding:"10px 12px", border:"1px solid var(--color-border-light)", borderRadius:"var(--radius-sm)",
                    background:"var(--color-bg)", color:"var(--color-text)", fontSize:13, fontFamily:"var(--font-body)", outline:"none", resize:"none", marginBottom:12
                  }}
                />
                <div style={{ marginBottom:16 }}>
                  <div style={{ fontSize:12, color:"var(--color-text-muted)", marginBottom:8, fontWeight:600 }}>Tactical Hints</div>
                  {phaseForm.hints.map((hint, i) => (
                    <div key={i} style={{ display:"flex", gap:8, marginBottom:8 }}>
                      <input
                        type="text"
                        placeholder={`Hint ${i + 1}`}
                        value={hint}
                        onChange={e => updatePhaseHints(i, e.target.value)}
                        style={{
                          flex:1, padding:"8px 10px", border:"1px solid var(--color-border-light)", borderRadius:"var(--radius-sm)",
                          background:"var(--color-bg)", color:"var(--color-text)", fontSize:12, fontFamily:"var(--font-body)", outline:"none"
                        }}
                      />
                      {phaseForm.hints.length > 1 && (
                        <button onClick={() => setPhaseForm({ ...phaseForm, hints: phaseForm.hints.filter((_, j) => j !== i) })}
                          style={{ padding:"4px 8px", border:"1px solid var(--color-accent-rose)", borderRadius:"var(--radius-sm)", background:"transparent", color:"var(--color-accent-rose)", cursor:"pointer", fontSize:12, fontFamily:"var(--font-body)" }}>−</button>
                      )}
                    </div>
                  ))}
                  <button onClick={() => setPhaseForm({ ...phaseForm, hints: [...phaseForm.hints, ""] })}
                    style={{ padding:"6px 12px", border:"1px dashed var(--color-border-light)", borderRadius:"var(--radius-sm)", background:"transparent", color:"var(--color-text-secondary)", cursor:"pointer", fontSize:12, fontFamily:"var(--font-body)" }}>+ Add Hint</button>
                </div>
                <button onClick={savePhase} style={{
                  padding:"10px 16px", border:"none", borderRadius:"var(--radius-sm)",
                  background:"var(--color-primary)", color:"#fff", fontSize:13, fontWeight:600,
                  cursor:"pointer", fontFamily:"var(--font-body)"
                }}>Save Phase</button>
              </div>
            )}

            {/* Phases List */}
            {phases.length > 0 && (
              <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
                {phases.map(phase => (
                  <div key={phase.id} style={{ background:"var(--color-surface)", border: editingPhaseId === phase.id ? "1px solid var(--color-primary)" : "1px solid var(--color-border)", borderRadius:"var(--radius-lg)", padding:20 }}>
                    {editingPhaseId === phase.id ? (
                      <div>
                        <input
                          type="text"
                          value={phaseForm.title}
                          onChange={e => setPhaseForm({ ...phaseForm, title: e.target.value })}
                          style={{
                            width:"100%", padding:"10px 12px", border:"1px solid var(--color-border-light)", borderRadius:"var(--radius-sm)",
                            background:"var(--color-bg)", color:"var(--color-text)", fontSize:13, fontFamily:"var(--font-body)", outline:"none", marginBottom:12
                          }}
                        />
                        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:12 }}>
                          <input
                            type="text"
                            value={phaseForm.date}
                            onChange={e => setPhaseForm({ ...phaseForm, date: e.target.value })}
                            style={{
                              padding:"10px 12px", border:"1px solid var(--color-border-light)", borderRadius:"var(--radius-sm)",
                              background:"var(--color-bg)", color:"var(--color-text)", fontSize:13, fontFamily:"var(--font-body)", outline:"none"
                            }}
                          />
                          <select value={phaseForm.character} onChange={e => setPhaseForm({ ...phaseForm, character: e.target.value })}
                            style={{
                              padding:"10px 12px", border:"1px solid var(--color-border-light)", borderRadius:"var(--radius-sm)",
                              background:"var(--color-bg)", color:"var(--color-text)", fontSize:13, fontFamily:"var(--font-body)", outline:"none"
                            }}>
                            <option value="">Select character</option>
                            {characters.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                          </select>
                        </div>
                        <textarea
                          value={phaseForm.setting}
                          onChange={e => setPhaseForm({ ...phaseForm, setting: e.target.value })}
                          rows={2}
                          style={{
                            width:"100%", padding:"10px 12px", border:"1px solid var(--color-border-light)", borderRadius:"var(--radius-sm)",
                            background:"var(--color-bg)", color:"var(--color-text)", fontSize:13, fontFamily:"var(--font-body)", outline:"none", resize:"none", marginBottom:12
                          }}
                        />
                        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:12 }}>
                          <textarea
                            value={phaseForm.objective}
                            onChange={e => setPhaseForm({ ...phaseForm, objective: e.target.value })}
                            rows={2}
                            style={{
                              padding:"10px 12px", border:"1px solid var(--color-border-light)", borderRadius:"var(--radius-sm)",
                              background:"var(--color-bg)", color:"var(--color-text)", fontSize:13, fontFamily:"var(--font-body)", outline:"none", resize:"none"
                            }}
                          />
                          <textarea
                            value={phaseForm.userGoal}
                            onChange={e => setPhaseForm({ ...phaseForm, userGoal: e.target.value })}
                            rows={2}
                            style={{
                              padding:"10px 12px", border:"1px solid var(--color-border-light)", borderRadius:"var(--radius-sm)",
                              background:"var(--color-bg)", color:"var(--color-text)", fontSize:13, fontFamily:"var(--font-body)", outline:"none", resize:"none"
                            }}
                          />
                        </div>
                        <div style={{ display:"flex", gap:8 }}>
                          <button onClick={savePhase} style={{
                            padding:"8px 14px", border:"none", borderRadius:"var(--radius-sm)",
                            background:"var(--color-primary)", color:"#fff", fontSize:12, fontWeight:600,
                            cursor:"pointer", fontFamily:"var(--font-body)"
                          }}>Save</button>
                          <button onClick={() => setEditingPhaseId(null)} style={{
                            padding:"8px 14px", border:"1px solid var(--color-border-light)", borderRadius:"var(--radius-sm)",
                            background:"transparent", color:"var(--color-text-secondary)", fontSize:12, fontWeight:600,
                            cursor:"pointer", fontFamily:"var(--font-body)"
                          }}>Cancel</button>
                        </div>
                      </div>
                    ) : (
                      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
                        <div style={{ flex:1 }}>
                          <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:6 }}>
                            <Badge color="gray" size="xs">Phase {phase.order}</Badge>
                            <span style={{ fontSize:12, fontFamily:"var(--font-mono)", color:"var(--color-text-muted)" }}>{phase.date}</span>
                          </div>
                          <h3 style={{ fontSize:16, fontWeight:600, marginBottom:6 }}>{phase.title}</h3>
                          <div style={{ fontSize:13, color:"var(--color-text-secondary)", marginBottom:8 }}>{getCharacterProfile(phase.character)?.name}</div>
                          <div style={{ fontSize:13, color:"var(--color-text-secondary)" }}>{phase.setting}</div>
                        </div>
                        <div style={{ display:"flex", gap:6 }}>
                          <button onClick={() => startSimulation(phase, "practice")} style={{
                            padding:"7px 14px", border:"none", borderRadius:"var(--radius-sm)",
                            background:"var(--color-primary)", color:"#fff", fontSize:12, fontWeight:600,
                            cursor:"pointer", fontFamily:"var(--font-body)"
                          }}>Practice</button>
                          <button onClick={() => startSimulation(phase, "tutorial")} style={{
                            padding:"7px 14px", border:"1px solid var(--color-border-light)", borderRadius:"var(--radius-sm)",
                            background:"transparent", color:"var(--color-text-secondary)", fontSize:12, fontWeight:600,
                            cursor:"pointer", fontFamily:"var(--font-body)"
                          }}>Tutorial</button>
                          <button onClick={() => startEditPhase(phase)} style={{
                            padding:"7px 14px", border:"1px solid var(--color-border-light)", borderRadius:"var(--radius-sm)",
                            background:"transparent", color:"var(--color-text-secondary)", fontSize:12, fontWeight:600,
                            cursor:"pointer", fontFamily:"var(--font-body)"
                          }}>Edit</button>
                          <button onClick={() => deletePhase(phase.id)} style={{
                            padding:"7px 14px", border:"1px solid var(--color-accent-rose)", borderRadius:"var(--radius-sm)",
                            background:"transparent", color:"var(--color-accent-rose)", fontSize:12, fontWeight:600,
                            cursor:"pointer", fontFamily:"var(--font-body)"
                          }}>Delete</button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── SIMULATE VIEW ──────────────────────────────── */}
        {view === "simulate" && selectedPhase && (
          <div style={{ display:"flex", height:"100%", flexDirection:"column" }}>
            {/* ────────────────────────────────────────────────────────────
                MODE-SPECIFIC HEADER
                ──────────────────────────────────────────────────────────── */}
            <div style={{
              padding:"16px 24px",
              borderBottom:"1px solid var(--color-border)",
              background: simMode === "practice" ? "rgba(99,102,241,0.08)" : "rgba(245,158,11,0.08)",
              display:"flex", alignItems:"center", justifyContent:"space-between"
            }}>
              <div style={{ display:"flex", alignItems:"center", gap:12 }}>
                <button onClick={() => setView("phases")} style={{ background:"none", border:"none", color:"var(--color-text-secondary)", cursor:"pointer", fontSize:18 }}>←</button>
                <div>
                  <div style={{ fontSize:14, fontWeight:600 }}>{selectedPhase.title}</div>
                  <div style={{ fontSize:12, color:"var(--color-text-secondary)", display:"flex", alignItems:"center", gap:8 }}>
                    <Badge color={simMode === "practice" ? "primary" : "amber"} size="xs">
                      {simMode === "practice" ? "SIMULATOR" : "TUTOR"}
                    </Badge>
                  </div>
                </div>
              </div>
              <div style={{ display:"flex", gap:8 }}>
                {simMode === "practice" && (
                  <button onClick={() => setShowHints(!showHints)} style={{
                    padding:"7px 14px", border:"1px solid var(--color-border-light)", borderRadius:"var(--radius-sm)",
                    background: showHints ? "rgba(99,102,241,0.15)" : "transparent",
                    color: showHints ? "var(--color-primary)" : "var(--color-text-secondary)",
                    fontSize:12, fontWeight:600, cursor:"pointer", fontFamily:"var(--font-body)"
                  }}>Hints {showHints ? "▼" : "▶"}</button>
                )}
                {messages.filter(m => m.role === "user").length >= 1 && (
                  <button onClick={requestAnalysis} disabled={isLoading} style={{
                    padding:"7px 14px", border:"1px solid var(--color-border-light)", borderRadius:"var(--radius-sm)",
                    background:"transparent", color: isLoading ? "var(--color-text-muted)" : "var(--color-accent-amber)", fontSize:12, fontWeight:600,
                    cursor: isLoading ? "not-allowed" : "pointer", fontFamily:"var(--font-body)"
                  }}>{isLoading ? "Analyzing..." : "◈ Analyze"}</button>
                )}
                {messages.filter(m => m.role === "user").length >= 1 && (
                  <button onClick={requestFeedback} disabled={isLoading} style={{
                    padding:"7px 14px", border:"1px solid var(--color-border-light)", borderRadius:"var(--radius-sm)",
                    background:"transparent", color: isLoading ? "var(--color-text-muted)" : "var(--color-accent-sky)", fontSize:12, fontWeight:600,
                    cursor: isLoading ? "not-allowed" : "pointer", fontFamily:"var(--font-body)"
                  }}>{isLoading ? "Assessing..." : "⚖ Situation"}</button>
                )}
                <button onClick={() => setShowCorrectionPanel(true)} style={{
                  padding:"7px 14px", border:"1px solid var(--color-border-light)", borderRadius:"var(--radius-sm)",
                  background:"transparent", color:"var(--color-text-secondary)", fontSize:12, fontWeight:600,
                  cursor:"pointer", fontFamily:"var(--font-body)", display:"flex", alignItems:"center", gap:4
                }}>
                  ◎ Calibrate {corrections.length > 0 && <span style={{ background:"var(--color-accent-rose)", color:"#fff", fontSize:10, borderRadius:"50%", width:16, height:16, display:"inline-flex", alignItems:"center", justifyContent:"center" }}>{corrections.length}</span>}
                </button>
                <button onClick={saveSession} style={{
                  padding:"7px 14px", border:"1px solid var(--color-border-light)", borderRadius:"var(--radius-sm)",
                  background:"transparent", color:"var(--color-text-secondary)", fontSize:12, fontWeight:600,
                  cursor:"pointer", fontFamily:"var(--font-body)"
                }}>Save</button>
                <button onClick={resetSimulation} style={{
                  padding:"7px 14px", border:"1px solid var(--color-border-light)", borderRadius:"var(--radius-sm)",
                  background:"transparent", color:"var(--color-text-secondary)", fontSize:12, fontWeight:600,
                  cursor:"pointer", fontFamily:"var(--font-body)"
                }}>Reset</button>
              </div>
            </div>

            {/* ────────────────────────────────────────────────────────────
                NEGOTIATION TABLE (both participants visible)
                ──────────────────────────────────────────────────────────── */}
            <div style={{
              padding:"16px 24px", borderBottom:"1px solid var(--color-border)",
              background:"var(--color-surface)", display:"flex", gap:16, alignItems:"stretch"
            }}>
              {/* Left card: Counterpart */}
              <div style={{ flex:1, display:"flex", flexDirection:"column", gap:8, paddingBottom:4, borderLeft:"4px solid var(--color-accent-rose)" }}>
                <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                  <div style={{
                    width:36, height:36, borderRadius:"50%", background:"var(--color-surface-active)",
                    display:"flex", alignItems:"center", justifyContent:"center", fontSize:13, fontWeight:700,
                    color:"var(--color-accent-rose)"
                  }}>
                    {getCharacterProfile(selectedPhase.character)?.name?.split(" ").map(n => n[0]).join("") || "?"}
                  </div>
                  <div>
                    <div style={{ fontSize:13, fontWeight:600, color:"var(--color-text)" }}>
                      {getCharacterProfile(selectedPhase.character)?.name || "Counterpart"}
                    </div>
                    <div style={{ fontSize:11, color:"var(--color-text-secondary)" }}>
                      {getCharacterProfile(selectedPhase.character)?.role || "Negotiator"}
                    </div>
                  </div>
                </div>
                <div>
                  <div style={{ fontSize:10, color:"var(--color-text-muted)", textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:4 }}>THEIR OBJECTIVE</div>
                  <div style={{ fontSize:13, color:"var(--color-text-secondary)", lineHeight:1.5 }}>{selectedPhase.objective}</div>
                </div>
              </div>

              {/* Divider */}
              <div style={{ padding:"0 8px", display:"flex", alignItems:"center", color:"var(--color-text-muted)" }}>◆</div>

              {/* Right card: You */}
              <div style={{ flex:1, display:"flex", flexDirection:"column", gap:8, paddingBottom:4, borderLeft:"4px solid var(--color-accent-emerald)" }}>
                <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                  <div style={{
                    width:36, height:36, borderRadius:"50%", background:"var(--color-primary)",
                    display:"flex", alignItems:"center", justifyContent:"center", fontSize:13, fontWeight:700,
                    color:"#fff"
                  }}>
                    Y
                  </div>
                  <div>
                    <div style={{ fontSize:13, fontWeight:600, color:"var(--color-text)" }}>You</div>
                    <div style={{ fontSize:11, color:"var(--color-text-secondary)" }}>Your Role</div>
                  </div>
                </div>
                <div>
                  <div style={{ fontSize:10, color:"var(--color-text-muted)", textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:4 }}>YOUR GOAL</div>
                  <div style={{ fontSize:13, color:"var(--color-text-secondary)", lineHeight:1.5 }}>{selectedPhase.userGoal}</div>
                </div>
              </div>
            </div>

            {/* ────────────────────────────────────────────────────────────
                HINTS BAR (Simulator only, toggle-based)
                ──────────────────────────────────────────────────────────── */}
            {simMode === "practice" && showHints && (
              <div style={{ padding:"12px 24px", background:"rgba(99,102,241,0.06)", borderBottom:"1px solid rgba(99,102,241,0.2)" }}>
                <div style={{ maxWidth:"100%", margin:"0 auto" }}>
                  <div style={{ display:"flex", flexWrap:"wrap", gap:8 }}>
                    {selectedPhase.hints && selectedPhase.hints.filter(h => h.trim()).map((hint, i) => (
                      <div key={i} style={{
                        padding:"8px 14px", borderRadius:"var(--radius-sm)",
                        background:"rgba(99,102,241,0.1)", border:"1px solid rgba(99,102,241,0.2)",
                        color:"var(--color-text-secondary)", fontSize:12, lineHeight:1.5
                      }}>
                        {hint}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ────────────────────────────────────────────────────────────
                MAIN CONTENT: Chat (Simulator) or Split Layout (Tutor)
                ──────────────────────────────────────────────────────────── */}
            {simMode === "practice" ? (
              /* ── SIMULATOR MODE: Full-width chat ─────────────────────── */
              <>
                <div style={{ flex:1, overflow:"auto", padding:"24px" }}>
                  <div style={{ maxWidth:720, margin:"0 auto" }}>
                    {messages.map((msg, i) => (
                      <div key={i} style={{ display:"flex", flexDirection:"column", alignItems: msg.role === "user" ? "flex-end" : "flex-start", marginBottom:20 }}>
                        <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:6 }}>
                          {msg.role === "counterpart" && (
                            <div style={{ width:28, height:28, borderRadius:"50%", background:"var(--color-surface-active)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:11, fontWeight:600, color:"var(--color-accent-rose)" }}>
                              {getCharacterProfile(selectedPhase.character)?.name?.split(" ").map(n => n[0]).join("") || "C"}
                            </div>
                          )}
                          <span style={{ fontSize:11, color:"var(--color-text-muted)" }}>
                            {msg.role === "counterpart" ? getCharacterProfile(selectedPhase.character)?.name : "You"}
                          </span>
                        </div>
                        <div style={{
                          maxWidth:"85%", padding:"14px 18px", borderRadius: msg.role === "user" ? "14px 14px 4px 14px" : "14px 14px 14px 4px",
                          background: msg.role === "user" ? "var(--color-primary)" : "var(--color-surface)",
                          border: msg.role === "user" ? "none" : "1px solid var(--color-border)",
                          color: msg.role === "user" ? "#fff" : "var(--color-text)",
                          fontSize:14, lineHeight:1.7
                        }}>
                          {msg.content}
                        </div>
                      </div>
                    ))}

                    {analysisVisible && currentAnalysis && (
                      <div style={{ background:"var(--color-surface)", border:"1px solid var(--color-border)", borderRadius:"var(--radius-lg)", padding:24, marginBottom:20 }}>
                        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:16 }}>
                          <h3 style={{ fontSize:15, fontWeight:600 }}>Performance Analysis</h3>
                          <div style={{
                            padding:"4px 14px", borderRadius:"999px", fontSize:13, fontWeight:700,
                            background:`${ratingColor(currentAnalysis.rating)}20`,
                            color:ratingColor(currentAnalysis.rating)
                          }}>{currentAnalysis.rating}</div>
                        </div>

                        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:20, marginBottom:16 }}>
                          <div>
                            <div style={{ fontSize:11, color:"var(--color-text-muted)", textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:8 }}>What Worked</div>
                            {currentAnalysis.whatWorked.map((w, i) => (
                              <div key={i} style={{ fontSize:13, color:"var(--color-text-secondary)", padding:"4px 0", display:"flex", gap:6 }}>
                                <span style={{ color:"var(--color-accent-emerald)" }}>+</span>{w}
                              </div>
                            ))}
                          </div>
                          <div>
                            <div style={{ fontSize:11, color:"var(--color-text-muted)", textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:8 }}>Signals Sent</div>
                            {currentAnalysis.signalsSent.map((s, i) => (
                              <div key={i} style={{ fontSize:13, color:"var(--color-text-secondary)", padding:"4px 0" }}>{s}</div>
                            ))}
                          </div>
                        </div>

                        <div style={{ marginTop:16, paddingTop:16, borderTop:"1px solid var(--color-border)", marginBottom:16 }}>
                          <div style={{ fontSize:11, color:"var(--color-text-muted)", textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:6 }}>Recommendation</div>
                          <div style={{ fontSize:13, color:"var(--color-accent-sky)", lineHeight:1.7 }}>{currentAnalysis.recommendation}</div>
                        </div>

                        <button onClick={() => setAnalysisVisible(false)} style={{
                          padding:"6px 12px", border:"none", borderRadius:"var(--radius-sm)",
                          background:"transparent", color:"var(--color-text-muted)", fontSize:12, cursor:"pointer",
                          fontFamily:"var(--font-body)"
                        }}>Continue Simulation →</button>
                      </div>
                    )}

                    {feedbackVisible && currentFeedback && (
                      <div style={{ background:"var(--color-surface)", border:"1px solid rgba(56,189,248,0.3)", borderRadius:"var(--radius-lg)", padding:24, marginBottom:20 }}>
                        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:20 }}>
                          <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                            <span style={{ fontSize:16 }}>⚖</span>
                            <h3 style={{ fontSize:15, fontWeight:600 }}>Situation Report</h3>
                          </div>
                          <button onClick={() => setFeedbackVisible(false)} style={{ background:"none", border:"none", color:"var(--color-text-muted)", fontSize:16, cursor:"pointer" }}>×</button>
                        </div>

                        {/* Two-party assessment side by side */}
                        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:20, marginBottom:20 }}>
                          {/* Counterpart */}
                          <div style={{ background:"var(--color-bg)", borderRadius:"var(--radius-md)", padding:16, borderLeft:"3px solid var(--color-accent-rose)" }}>
                            <div style={{ fontSize:12, fontWeight:700, color:"var(--color-accent-rose)", marginBottom:10, textTransform:"uppercase", letterSpacing:"0.05em" }}>{getCharacterProfile(selectedPhase.character)?.name || "Counterpart"}</div>
                            <div style={{ fontSize:13, color:"var(--color-text-secondary)", lineHeight:1.7, marginBottom:12 }}>{currentFeedback.counterpartAssessment?.performance}</div>
                            {(currentFeedback.counterpartAssessment?.tacticalMoves || []).length > 0 && (
                              <div style={{ marginBottom:10 }}>
                                <div style={{ fontSize:10, color:"var(--color-text-muted)", textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:4 }}>Tactical Moves</div>
                                {currentFeedback.counterpartAssessment.tacticalMoves.map((m, i) => (
                                  <div key={i} style={{ fontSize:12, color:"var(--color-text-secondary)", padding:"2px 0", display:"flex", gap:6 }}>
                                    <span style={{ color:"var(--color-accent-rose)", flexShrink:0 }}>→</span>{m}
                                  </div>
                                ))}
                              </div>
                            )}
                            {(currentFeedback.counterpartAssessment?.mistakes || []).length > 0 && (
                              <div style={{ marginBottom:10 }}>
                                <div style={{ fontSize:10, color:"var(--color-text-muted)", textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:4 }}>Mistakes / Missed</div>
                                {currentFeedback.counterpartAssessment.mistakes.map((m, i) => (
                                  <div key={i} style={{ fontSize:12, color:"var(--color-accent-amber)", padding:"2px 0" }}>— {m}</div>
                                ))}
                              </div>
                            )}
                            <div style={{ padding:"6px 10px", background:"rgba(244,63,94,0.08)", borderRadius:"var(--radius-sm)", fontSize:12, color:"var(--color-accent-rose)", fontWeight:600 }}>
                              Leverage: {currentFeedback.counterpartAssessment?.leveragePosition || "N/A"}
                            </div>
                          </div>

                          {/* You */}
                          <div style={{ background:"var(--color-bg)", borderRadius:"var(--radius-md)", padding:16, borderLeft:"3px solid var(--color-accent-emerald)" }}>
                            <div style={{ fontSize:12, fontWeight:700, color:"var(--color-accent-emerald)", marginBottom:10, textTransform:"uppercase", letterSpacing:"0.05em" }}>You</div>
                            <div style={{ fontSize:13, color:"var(--color-text-secondary)", lineHeight:1.7, marginBottom:12 }}>{currentFeedback.userAssessment?.performance}</div>
                            {(currentFeedback.userAssessment?.tacticalMoves || []).length > 0 && (
                              <div style={{ marginBottom:10 }}>
                                <div style={{ fontSize:10, color:"var(--color-text-muted)", textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:4 }}>Tactical Moves</div>
                                {currentFeedback.userAssessment.tacticalMoves.map((m, i) => (
                                  <div key={i} style={{ fontSize:12, color:"var(--color-text-secondary)", padding:"2px 0", display:"flex", gap:6 }}>
                                    <span style={{ color:"var(--color-accent-emerald)", flexShrink:0 }}>→</span>{m}
                                  </div>
                                ))}
                              </div>
                            )}
                            {(currentFeedback.userAssessment?.mistakes || []).length > 0 && (
                              <div style={{ marginBottom:10 }}>
                                <div style={{ fontSize:10, color:"var(--color-text-muted)", textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:4 }}>Mistakes / Missed</div>
                                {currentFeedback.userAssessment.mistakes.map((m, i) => (
                                  <div key={i} style={{ fontSize:12, color:"var(--color-accent-amber)", padding:"2px 0" }}>— {m}</div>
                                ))}
                              </div>
                            )}
                            <div style={{ padding:"6px 10px", background:"rgba(16,185,129,0.08)", borderRadius:"var(--radius-sm)", fontSize:12, color:"var(--color-accent-emerald)", fontWeight:600 }}>
                              Leverage: {currentFeedback.userAssessment?.leveragePosition || "N/A"}
                            </div>
                          </div>
                        </div>

                        {/* Power balance */}
                        <div style={{ padding:16, background:"rgba(56,189,248,0.06)", borderRadius:"var(--radius-md)", marginBottom:16 }}>
                          <div style={{ fontSize:11, color:"var(--color-accent-sky)", fontWeight:700, textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:6 }}>Balance of Power</div>
                          <div style={{ fontSize:13, color:"var(--color-text)", lineHeight:1.7 }}>{currentFeedback.powerBalance}</div>
                        </div>

                        {/* Probable outcome */}
                        <div style={{ padding:16, background:"var(--color-bg)", borderRadius:"var(--radius-md)", border:"1px solid var(--color-border)", marginBottom:16 }}>
                          <div style={{ fontSize:11, color:"var(--color-text-muted)", fontWeight:700, textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:6 }}>Probable Outcome If Stopped Here</div>
                          <div style={{ fontSize:14, color:"var(--color-text)", lineHeight:1.7 }}>{currentFeedback.probableOutcome}</div>
                        </div>

                        {/* Critical moment */}
                        {currentFeedback.criticalMoment && (
                          <div style={{ padding:12, background:"rgba(245,158,11,0.06)", borderRadius:"var(--radius-sm)", borderLeft:"3px solid var(--color-accent-amber)" }}>
                            <div style={{ fontSize:11, color:"var(--color-accent-amber)", fontWeight:600, marginBottom:4 }}>Critical Moment</div>
                            <div style={{ fontSize:12, color:"var(--color-text-secondary)", lineHeight:1.6, fontStyle:"italic" }}>{currentFeedback.criticalMoment}</div>
                          </div>
                        )}
                      </div>
                    )}

                    {isLoading && (
                      <div style={{ display:"flex", flexDirection:"column", alignItems:"flex-start", marginBottom:20 }}>
                        <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:6 }}>
                          <div style={{ width:28, height:28, borderRadius:"50%", background:"var(--color-surface-active)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:11, fontWeight:600, color:"var(--color-accent-rose)" }}>
                            {getCharacterProfile(selectedPhase.character)?.name?.split(" ").map(n => n[0]).join("") || "C"}
                          </div>
                          <span style={{ fontSize:11, color:"var(--color-text-muted)" }}>{getCharacterProfile(selectedPhase.character)?.name}</span>
                        </div>
                        <div style={{
                          padding:"14px 18px", borderRadius:"14px 14px 14px 4px",
                          background:"var(--color-surface)", border:"1px solid var(--color-border)",
                          fontSize:14, color:"var(--color-text-muted)", display:"flex", alignItems:"center", gap:4
                        }}>
                          <span style={{ animation:"pulse 1.2s ease-in-out infinite" }}>●</span>
                          <span style={{ animation:"pulse 1.2s ease-in-out 0.2s infinite" }}>●</span>
                          <span style={{ animation:"pulse 1.2s ease-in-out 0.4s infinite" }}>●</span>
                          <style>{`@keyframes pulse { 0%,100% { opacity:0.3 } 50% { opacity:1 } }`}</style>
                        </div>
                      </div>
                    )}

                    <div ref={chatEndRef} />
                  </div>
                </div>

                <div style={{ padding:"16px 24px", borderTop:"1px solid var(--color-border)", background:"var(--color-surface)" }}>
                  <div style={{ maxWidth:720, margin:"0 auto", display:"flex", gap:10, alignItems:"flex-end" }}>
                    <div style={{ flex:1, position:"relative" }}>
                      <textarea
                        ref={inputRef}
                        value={inputText}
                        onChange={e => setInputText(e.target.value)}
                        onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
                        placeholder="Your response..."
                        rows={2}
                        style={{
                          width:"100%", padding:"12px 16px", border:"1px solid var(--color-border-light)",
                          borderRadius:"var(--radius-md)", background:"var(--color-bg)", color:"var(--color-text)",
                          fontSize:14, fontFamily:"var(--font-body)", resize:"none", lineHeight:1.6,
                          outline:"none"
                        }}
                      />
                    </div>
                    <button onClick={sendMessage} disabled={!inputText.trim() || isLoading} style={{
                      padding:"10px 20px", border:"none", borderRadius:"var(--radius-md)",
                      background: inputText.trim() && !isLoading ? "var(--color-primary)" : "var(--color-surface-active)",
                      color: inputText.trim() && !isLoading ? "#fff" : "var(--color-text-muted)",
                      fontSize:14, fontWeight:600, cursor: inputText.trim() && !isLoading ? "pointer" : "not-allowed",
                      fontFamily:"var(--font-body)", transition:"var(--transition)", flexShrink:0
                    }}>{isLoading ? "..." : "Send"}</button>
                  </div>
                </div>
              </>
            ) : (
              /* ── TUTOR MODE: Split layout (chat left, coaching right) ──── */
              <div style={{ display:"flex", flex:1, overflow:"hidden", gap:1, borderTop:"1px solid var(--color-border)" }}>
                {/* Left: Chat panel (~60%) */}
                <div style={{ flex:"0 0 60%", display:"flex", flexDirection:"column", overflow:"hidden" }}>
                  <div style={{ flex:1, overflow:"auto", padding:"24px" }}>
                    <div style={{ maxWidth:"100%" }}>
                      {messages.map((msg, i) => (
                        <div key={i} style={{ display:"flex", flexDirection:"column", alignItems: msg.role === "user" ? "flex-end" : "flex-start", marginBottom:20 }}>
                          <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:6 }}>
                            {msg.role === "counterpart" && (
                              <div style={{ width:28, height:28, borderRadius:"50%", background:"var(--color-surface-active)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:11, fontWeight:600, color:"var(--color-accent-rose)" }}>
                                {getCharacterProfile(selectedPhase.character)?.name?.split(" ").map(n => n[0]).join("") || "C"}
                              </div>
                            )}
                            <span style={{ fontSize:11, color:"var(--color-text-muted)" }}>
                              {msg.role === "counterpart" ? getCharacterProfile(selectedPhase.character)?.name : "You"}
                            </span>
                          </div>
                          <div style={{
                            maxWidth:"85%", padding:"14px 18px", borderRadius: msg.role === "user" ? "14px 14px 4px 14px" : "14px 14px 14px 4px",
                            background: msg.role === "user" ? "var(--color-primary)" : "var(--color-surface)",
                            border: msg.role === "user" ? "none" : "1px solid var(--color-border)",
                            color: msg.role === "user" ? "#fff" : "var(--color-text)",
                            fontSize:14, lineHeight:1.7
                          }}>
                            {msg.content}
                          </div>
                        </div>
                      ))}

                      {isLoading && (
                        <div style={{ display:"flex", flexDirection:"column", alignItems:"flex-start", marginBottom:20 }}>
                          <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:6 }}>
                            <div style={{ width:28, height:28, borderRadius:"50%", background:"var(--color-surface-active)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:11, fontWeight:600, color:"var(--color-accent-rose)" }}>
                              {getCharacterProfile(selectedPhase.character)?.name?.split(" ").map(n => n[0]).join("") || "C"}
                            </div>
                            <span style={{ fontSize:11, color:"var(--color-text-muted)" }}>{getCharacterProfile(selectedPhase.character)?.name}</span>
                          </div>
                          <div style={{
                            padding:"14px 18px", borderRadius:"14px 14px 14px 4px",
                            background:"var(--color-surface)", border:"1px solid var(--color-border)",
                            fontSize:14, color:"var(--color-text-muted)", display:"flex", alignItems:"center", gap:4
                          }}>
                            <span style={{ animation:"pulse 1.2s ease-in-out infinite" }}>●</span>
                            <span style={{ animation:"pulse 1.2s ease-in-out 0.2s infinite" }}>●</span>
                            <span style={{ animation:"pulse 1.2s ease-in-out 0.4s infinite" }}>●</span>
                            <style>{`@keyframes pulse { 0%,100% { opacity:0.3 } 50% { opacity:1 } }`}</style>
                          </div>
                        </div>
                      )}

                      {/* Analysis Panel - Available in Tutor too */}
                      {analysisVisible && currentAnalysis && (
                        <div style={{ background:"var(--color-surface)", border:"1px solid var(--color-border)", borderRadius:"var(--radius-lg)", padding:20, marginBottom:16 }}>
                          <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:12 }}>
                            <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                              <span style={{ fontSize:14 }}>◈</span>
                              <h3 style={{ fontSize:14, fontWeight:600 }}>Performance Analysis</h3>
                            </div>
                            <div style={{ padding:"3px 12px", borderRadius:"999px", fontSize:12, fontWeight:700, background:`${ratingColor(currentAnalysis.rating)}20`, color:ratingColor(currentAnalysis.rating) }}>{currentAnalysis.rating}</div>
                          </div>
                          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16 }}>
                            <div>
                              <div style={{ fontSize:10, color:"var(--color-text-muted)", textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:6 }}>What Worked</div>
                              {(currentAnalysis.whatWorked || []).map((w, i) => (
                                <div key={i} style={{ fontSize:12, color:"var(--color-text-secondary)", padding:"3px 0", display:"flex", gap:6 }}>
                                  <span style={{ color:"var(--color-accent-emerald)" }}>+</span>{w}
                                </div>
                              ))}
                            </div>
                            <div>
                              <div style={{ fontSize:10, color:"var(--color-text-muted)", textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:6 }}>Signals Sent</div>
                              {(currentAnalysis.signalsSent || []).map((s, i) => (
                                <div key={i} style={{ fontSize:12, color:"var(--color-text-secondary)", padding:"3px 0" }}>{s}</div>
                              ))}
                            </div>
                          </div>
                          <div style={{ marginTop:12, paddingTop:12, borderTop:"1px solid var(--color-border)" }}>
                            <div style={{ fontSize:10, color:"var(--color-text-muted)", textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:4 }}>Recommendation</div>
                            <div style={{ fontSize:12, color:"var(--color-accent-sky)", lineHeight:1.6 }}>{currentAnalysis.recommendation}</div>
                          </div>
                          <button onClick={() => setAnalysisVisible(false)} style={{ marginTop:10, padding:"5px 10px", border:"none", borderRadius:"var(--radius-sm)", background:"transparent", color:"var(--color-text-muted)", fontSize:11, cursor:"pointer", fontFamily:"var(--font-body)" }}>Continue →</button>
                        </div>
                      )}

                      {/* Feedback Panel - Tutor Mode */}
                      {feedbackVisible && currentFeedback && (
                        <div style={{ background:"var(--color-surface)", border:"1px solid rgba(56,189,248,0.3)", borderRadius:"var(--radius-lg)", padding:20, marginBottom:16 }}>
                          <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:16 }}>
                            <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                              <span style={{ fontSize:14 }}>⚖</span>
                              <h3 style={{ fontSize:14, fontWeight:600 }}>Situation Report</h3>
                            </div>
                            <button onClick={() => setFeedbackVisible(false)} style={{ background:"none", border:"none", color:"var(--color-text-muted)", fontSize:14, cursor:"pointer" }}>×</button>
                          </div>
                          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:12 }}>
                            <div style={{ background:"var(--color-bg)", borderRadius:"var(--radius-sm)", padding:12, borderLeft:"3px solid var(--color-accent-rose)" }}>
                              <div style={{ fontSize:10, fontWeight:700, color:"var(--color-accent-rose)", marginBottom:6, textTransform:"uppercase", letterSpacing:"0.05em" }}>{getCharacterProfile(selectedPhase.character)?.name || "Counterpart"}</div>
                              <div style={{ fontSize:12, color:"var(--color-text-secondary)", lineHeight:1.6 }}>{currentFeedback.counterpartAssessment?.performance}</div>
                              <div style={{ marginTop:8, fontSize:11, color:"var(--color-accent-rose)", fontWeight:600 }}>Leverage: {currentFeedback.counterpartAssessment?.leveragePosition || "N/A"}</div>
                            </div>
                            <div style={{ background:"var(--color-bg)", borderRadius:"var(--radius-sm)", padding:12, borderLeft:"3px solid var(--color-accent-emerald)" }}>
                              <div style={{ fontSize:10, fontWeight:700, color:"var(--color-accent-emerald)", marginBottom:6, textTransform:"uppercase", letterSpacing:"0.05em" }}>You</div>
                              <div style={{ fontSize:12, color:"var(--color-text-secondary)", lineHeight:1.6 }}>{currentFeedback.userAssessment?.performance}</div>
                              <div style={{ marginTop:8, fontSize:11, color:"var(--color-accent-emerald)", fontWeight:600 }}>Leverage: {currentFeedback.userAssessment?.leveragePosition || "N/A"}</div>
                            </div>
                          </div>
                          <div style={{ padding:10, background:"rgba(56,189,248,0.06)", borderRadius:"var(--radius-sm)", marginBottom:8 }}>
                            <div style={{ fontSize:10, color:"var(--color-accent-sky)", fontWeight:700, textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:4 }}>Probable Outcome</div>
                            <div style={{ fontSize:12, color:"var(--color-text)", lineHeight:1.6 }}>{currentFeedback.probableOutcome}</div>
                          </div>
                          <button onClick={() => setFeedbackVisible(false)} style={{ padding:"5px 10px", border:"none", borderRadius:"var(--radius-sm)", background:"transparent", color:"var(--color-text-muted)", fontSize:11, cursor:"pointer", fontFamily:"var(--font-body)" }}>Continue →</button>
                        </div>
                      )}

                      <div ref={chatEndRef} />
                    </div>
                  </div>

                  <div style={{ padding:"16px 20px", borderTop:"1px solid var(--color-border)", background:"var(--color-surface)" }}>
                    <div style={{ display:"flex", gap:10, alignItems:"flex-end" }}>
                      <div style={{ flex:1, position:"relative" }}>
                        <textarea
                          ref={inputRef}
                          value={inputText}
                          onChange={e => setInputText(e.target.value)}
                          onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
                          placeholder="Your response..."
                          rows={2}
                          style={{
                            width:"100%", padding:"12px 16px", border:"1px solid var(--color-border-light)",
                            borderRadius:"var(--radius-md)", background:"var(--color-bg)", color:"var(--color-text)",
                            fontSize:14, fontFamily:"var(--font-body)", resize:"none", lineHeight:1.6,
                            outline:"none"
                          }}
                        />
                      </div>
                      <button onClick={sendMessage} disabled={!inputText.trim() || isLoading} style={{
                        padding:"10px 16px", border:"none", borderRadius:"var(--radius-md)",
                        background: inputText.trim() && !isLoading ? "var(--color-primary)" : "var(--color-surface-active)",
                        color: inputText.trim() && !isLoading ? "#fff" : "var(--color-text-muted)",
                        fontSize:13, fontWeight:600, cursor: inputText.trim() && !isLoading ? "pointer" : "not-allowed",
                        fontFamily:"var(--font-body)", transition:"var(--transition)", flexShrink:0, whiteSpace:"nowrap"
                      }}>{isLoading ? "..." : "Send"}</button>
                    </div>
                  </div>
                </div>

                {/* Right: Coaching panel (~40%, amber-accented) */}
                <div style={{
                  flex:"0 0 40%", display:"flex", flexDirection:"column",
                  background:"rgba(245,158,11,0.03)", borderLeft:"1px solid var(--color-border)"
                }}>
                  <div style={{ padding:"16px 20px", borderBottom:"1px solid var(--color-border)", display:"flex", alignItems:"center", justifyContent:"space-between" }}>
                    <h3 style={{ fontSize:14, fontWeight:600, color:"var(--color-accent-amber)" }}>Negotiation Coach</h3>
                  </div>

                  <div style={{ flex:1, overflow:"auto", padding:"16px 20px" }}>
                    {/* Always-visible hints */}
                    {selectedPhase.hints && selectedPhase.hints.filter(h => h.trim()).length > 0 && (
                      <div style={{ marginBottom:20 }}>
                        <div style={{ fontSize:11, color:"var(--color-text-muted)", textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:8 }}>Hints</div>
                        <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
                          {selectedPhase.hints.filter(h => h.trim()).map((hint, i) => (
                            <div key={i} style={{
                              padding:"10px 12px", borderRadius:"var(--radius-sm)",
                              background:"rgba(245,158,11,0.1)", border:"1px solid rgba(245,158,11,0.2)",
                              color:"var(--color-text-secondary)", fontSize:12, lineHeight:1.5
                            }}>
                              {hint}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Optimal response display */}
                    {tutorialResponse && (
                      <div style={{ background:"rgba(245,158,11,0.1)", border:"1px solid rgba(245,158,11,0.2)", borderRadius:"var(--radius-lg)", padding:16 }}>
                        <div style={{ fontSize:11, color:"var(--color-text-muted)", textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:8, fontWeight:600 }}>OPTIMAL RESPONSE</div>
                        <div style={{ fontSize:13, color:"var(--color-text)", lineHeight:1.7, marginBottom:14, fontStyle:"italic", paddingLeft:10, borderLeft:"3px solid var(--color-accent-amber)" }}>
                          "{tutorialResponse.words}"
                        </div>

                        <div style={{ marginBottom:12 }}>
                          <div style={{ fontSize:10, color:"var(--color-text-muted)", textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:6, fontWeight:600 }}>STRATEGIC REASONING</div>
                          <div style={{ fontSize:12, color:"var(--color-text-secondary)", lineHeight:1.6 }}>{tutorialResponse.reasoning}</div>
                        </div>

                        <div style={{ marginBottom:14 }}>
                          <div style={{ fontSize:10, color:"var(--color-text-muted)", textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:6, fontWeight:600 }}>WATCH FOR</div>
                          <div style={{ fontSize:12, color:"var(--color-text-secondary)", lineHeight:1.6 }}>{tutorialResponse.watchFor}</div>
                        </div>

                        <button onClick={() => { setInputText(tutorialResponse.words); setTutorialResponse(null); }} style={{
                          width:"100%", padding:"10px 12px", border:"1px solid rgba(245,158,11,0.3)", borderRadius:"var(--radius-sm)",
                          background:"transparent", color:"var(--color-accent-amber)", fontSize:12, fontWeight:600,
                          cursor:"pointer", fontFamily:"var(--font-body)"
                        }}>Use This Response</button>
                      </div>
                    )}
                  </div>

                  {/* Generate Optimal button */}
                  <div style={{ padding:"16px 20px", borderTop:"1px solid var(--color-border)" }}>
                    <button onClick={requestTutorial} disabled={isLoading} style={{
                      width:"100%", padding:"12px 16px", border:"1px solid var(--color-accent-amber)", borderRadius:"var(--radius-md)",
                      background: isLoading ? "transparent" : "transparent",
                      color: isLoading ? "var(--color-text-muted)" : "var(--color-accent-amber)",
                      fontSize:13, fontWeight:600, cursor: isLoading ? "not-allowed" : "pointer",
                      fontFamily:"var(--font-body)", transition:"var(--transition)"
                    }}>{isLoading ? "Generating..." : "Generate Optimal Response"}</button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {view === "simulate" && !selectedPhase && (
          <div style={{ display:"flex", alignItems:"center", justifyContent:"center", height:"100%", flexDirection:"column", gap:12 }}>
            <div style={{ fontSize:48, opacity:0.2 }}>▶</div>
            <div style={{ fontSize:16, color:"var(--color-text-secondary)" }}>Select a phase to begin simulation</div>
            <button onClick={() => setView("phases")} style={{
              padding:"10px 20px", border:"none", borderRadius:"var(--radius-md)",
              background:"var(--color-primary)", color:"#fff", fontSize:14, fontWeight:600,
              cursor:"pointer", fontFamily:"var(--font-body)", marginTop:8
            }}>Go to Phases</button>
          </div>
        )}

        {/* ── HISTORY VIEW ───────────────────────────────── */}
        {view === "history" && (
          <div style={{ maxWidth:960, margin:"0 auto", padding:"40px 32px" }}>
            <h1 style={{ fontSize:26, fontWeight:700, letterSpacing:"-0.02em", marginBottom:8 }}>Session History</h1>
            <p style={{ fontSize:14, color:"var(--color-text-secondary)", marginBottom:28 }}>{sessions.length} saved simulation{sessions.length !== 1 ? "s" : ""}</p>

            {sessions.length === 0 ? (
              <div style={{ background:"var(--color-surface)", border:"1px solid var(--color-border)", borderRadius:"var(--radius-lg)", padding:48, textAlign:"center" }}>
                <div style={{ fontSize:36, opacity:0.15, marginBottom:8 }}>◷</div>
                <div style={{ fontSize:15, color:"var(--color-text-secondary)", marginBottom:16 }}>No sessions yet</div>
                <button onClick={() => setView("phases")} style={{
                  padding:"10px 20px", border:"none", borderRadius:"var(--radius-md)",
                  background:"var(--color-primary)", color:"#fff", fontSize:14, fontWeight:600,
                  cursor:"pointer", fontFamily:"var(--font-body)"
                }}>Start a Simulation</button>
              </div>
            ) : (
              <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
                {sessions.map((session) => (
                  <div key={session.id} style={{ background:"var(--color-surface)", border:"1px solid var(--color-border)", borderRadius:"var(--radius-lg)", padding:20 }}>
                    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
                      <div>
                        <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:6 }}>
                          <Badge color={session.mode === "practice" ? "primary" : "amber"} size="xs">{session.mode}</Badge>
                          {session.analysis && <Badge color={session.analysis.rating === "Excellent" ? "emerald" : session.analysis.rating === "Good" ? "sky" : "rose"} size="xs">{session.analysis.rating}</Badge>}
                          <span style={{ fontSize:12, fontFamily:"var(--font-mono)", color:"var(--color-text-muted)" }}>{session.turnCount} turn{session.turnCount !== 1 ? "s" : ""}</span>
                        </div>
                        <div style={{ fontSize:15, fontWeight:600 }}>{session.phaseTitle}</div>
                        <div style={{ fontSize:12, color:"var(--color-text-secondary)", marginTop:4 }}>{new Date(session.timestamp).toLocaleString()}</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── CALIBRATE VIEW ─────────────────────────────── */}
        {view === "calibrate" && (
          <div style={{ maxWidth:960, margin:"0 auto", padding:"40px 32px" }}>
            <h1 style={{ fontSize:26, fontWeight:700, letterSpacing:"-0.02em", marginBottom:8 }}>Calibrate AI</h1>
            <p style={{ fontSize:14, color:"var(--color-text-secondary)", marginBottom:24 }}>Add corrections to improve AI accuracy</p>

            {showCorrectionPanel && (
              <div style={{ background:"var(--color-surface)", border:"1px solid var(--color-border)", borderRadius:"var(--radius-lg)", padding:24, marginBottom:28 }}>
                <h3 style={{ fontSize:15, fontWeight:600, marginBottom:16 }}>Add Correction</h3>
                <select value={correctionTarget} onChange={e => setCorrectionTarget(e.target.value)}
                  style={{
                    width:"100%", padding:"10px 12px", border:"1px solid var(--color-border-light)", borderRadius:"var(--radius-sm)",
                    background:"var(--color-bg)", color:"var(--color-text)", fontSize:13, fontFamily:"var(--font-body)", outline:"none", marginBottom:12
                  }}>
                  <option value="general">General</option>
                  {characters.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <textarea
                  placeholder="Correction (e.g. 'This character would never say that')"
                  value={correctionText}
                  onChange={e => setCorrectionText(e.target.value)}
                  rows={3}
                  style={{
                    width:"100%", padding:"10px 12px", border:"1px solid var(--color-border-light)", borderRadius:"var(--radius-sm)",
                    background:"var(--color-bg)", color:"var(--color-text)", fontSize:13, fontFamily:"var(--font-body)", outline:"none", resize:"none", marginBottom:12
                  }}
                />
                <div style={{ display:"flex", gap:8 }}>
                  <button onClick={addCorrection} style={{
                    padding:"10px 16px", border:"none", borderRadius:"var(--radius-sm)",
                    background:"var(--color-primary)", color:"#fff", fontSize:13, fontWeight:600,
                    cursor:"pointer", fontFamily:"var(--font-body)"
                  }}>Add Correction</button>
                  <button onClick={() => setShowCorrectionPanel(false)} style={{
                    padding:"10px 16px", border:"1px solid var(--color-border-light)", borderRadius:"var(--radius-sm)",
                    background:"transparent", color:"var(--color-text-secondary)", fontSize:13, fontWeight:600,
                    cursor:"pointer", fontFamily:"var(--font-body)"
                  }}>Cancel</button>
                </div>
              </div>
            )}

            {corrections.length > 0 ? (
              <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
                {corrections.map(corr => (
                  <div key={corr.id} style={{ background:"var(--color-surface)", border:"1px solid var(--color-border)", borderRadius:"var(--radius-lg)", padding:16 }}>
                    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
                      <div style={{ flex:1 }}>
                        <div style={{ fontSize:12, color:"var(--color-text-muted)", marginBottom:6 }}>
                          {correctionTarget === "general" ? "General" : characters.find(c => c.id === correctionTarget)?.name}
                        </div>
                        <div style={{ fontSize:14, color:"var(--color-text-secondary)", lineHeight:1.6 }}>{corr.text}</div>
                      </div>
                      <button onClick={() => deleteCorrection(corr.id)} style={{
                        border:"none", background:"transparent", color:"var(--color-accent-rose)", cursor:"pointer", fontSize:16
                      }}>×</button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ background:"var(--color-surface)", border:"1px solid var(--color-border)", borderRadius:"var(--radius-lg)", padding:32, textAlign:"center" }}>
                <div style={{ fontSize:36, opacity:0.15, marginBottom:8 }}>◎</div>
                <div style={{ fontSize:15, color:"var(--color-text-secondary)" }}>No corrections yet</div>
              </div>
            )}
          </div>
        )}

        {/* ── SETTINGS MODAL ─────────────────────────────── */}
        {showSettings && (
          <div style={{ position:"fixed", top:0, left:0, right:0, bottom:0, background:"rgba(0,0,0,0.5)", display:"flex", alignItems:"center", justifyContent:"center", zIndex:9999 }}>
            <div style={{ background:"var(--color-surface)", border:"1px solid var(--color-border)", borderRadius:"var(--radius-lg)", padding:32, maxWidth:400, width:"90%" }}>
              <h2 style={{ fontSize:18, fontWeight:700, marginBottom:16 }}>API Configuration</h2>
              <p style={{ fontSize:13, color:"var(--color-text-secondary)", marginBottom:16 }}>Enter your Anthropic API key to enable simulations.</p>
              <input
                type="password"
                placeholder="sk-ant-..."
                value={apiKeyInput}
                onChange={e => setApiKeyInput(e.target.value)}
                style={{
                  width:"100%", padding:"10px 12px", border:"1px solid var(--color-border-light)", borderRadius:"var(--radius-sm)",
                  background:"var(--color-bg)", color:"var(--color-text)", fontSize:13, fontFamily:"var(--font-body)", outline:"none", marginBottom:16
                }}
              />
              <div style={{ display:"flex", gap:8 }}>
                <button onClick={() => { setApiKey(apiKeyInput); setShowSettings(false); }} style={{
                  flex:1, padding:"10px", border:"none", borderRadius:"var(--radius-sm)",
                  background:"var(--color-primary)", color:"#fff", fontSize:13, fontWeight:600,
                  cursor:"pointer", fontFamily:"var(--font-body)"
                }}>Save Key</button>
                <button onClick={() => setShowSettings(false)} style={{
                  flex:1, padding:"10px", border:"1px solid var(--color-border-light)", borderRadius:"var(--radius-sm)",
                  background:"transparent", color:"var(--color-text-secondary)", fontSize:13, fontWeight:600,
                  cursor:"pointer", fontFamily:"var(--font-body)"
                }}>Cancel</button>
              </div>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}
