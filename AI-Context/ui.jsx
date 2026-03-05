import { useState } from "react";

const screens = [
  "Dashboard",
  "Log Evento",
  "Eventos",
  "Formulários",
  "Novo Evento",
  "Novo Formulário",
];

const colors = {
  bg: "#0e0e0f",
  surface: "#161618",
  surfaceHover: "#1e1e21",
  border: "#2a2a2e",
  accent: "#c9a84c",
  accentSoft: "#c9a84c22",
  accentMid: "#c9a84c55",
  text: "#f0ede8",
  textMuted: "#888885",
  textFaint: "#444442",
  green: "#4caf82",
  red: "#e05a5a",
  blue: "#5a8de0",
  purple: "#9b72cf",
};

const Label = ({ children, color = colors.textMuted, size = 10 }) => (
  <span style={{
    fontFamily: "'DM Mono', monospace",
    fontSize: size,
    letterSpacing: "0.12em",
    textTransform: "uppercase",
    color,
  }}>{children}</span>
);

const Tag = ({ children, color = colors.accent }) => (
  <span style={{
    background: color + "22",
    border: `1px solid ${color}44`,
    color,
    borderRadius: 4,
    padding: "2px 8px",
    fontSize: 11,
    fontFamily: "'DM Mono', monospace",
    letterSpacing: "0.06em",
  }}>{children}</span>
);

const Card = ({ children, style = {}, onClick }) => (
  <div onClick={onClick} style={{
    background: colors.surface,
    border: `1px solid ${colors.border}`,
    borderRadius: 12,
    padding: "18px 20px",
    cursor: onClick ? "pointer" : "default",
    transition: "border-color 0.15s",
    ...style,
  }}
    onMouseEnter={e => onClick && (e.currentTarget.style.borderColor = colors.accentMid)}
    onMouseLeave={e => onClick && (e.currentTarget.style.borderColor = colors.border)}
  >{children}</div>
);

const Pill = ({ label, active, onClick }) => (
  <button onClick={onClick} style={{
    background: active ? colors.accent : "transparent",
    color: active ? "#0e0e0f" : colors.textMuted,
    border: `1px solid ${active ? colors.accent : colors.border}`,
    borderRadius: 20,
    padding: "5px 14px",
    fontSize: 12,
    fontFamily: "'DM Mono', monospace",
    letterSpacing: "0.06em",
    cursor: "pointer",
    transition: "all 0.15s",
  }}>{label}</button>
);

// ── Mini bar chart ─────────────────────────────────────────
const MiniBar = ({ data, color = colors.accent, height = 48 }) => {
  const max = Math.max(...data);
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 3, height }}>
      {data.map((v, i) => (
        <div key={i} style={{
          flex: 1,
          height: `${(v / max) * 100}%`,
          background: i === data.length - 1 ? color : color + "44",
          borderRadius: "3px 3px 0 0",
          minHeight: 3,
        }} />
      ))}
    </div>
  );
};

// ── Mini sparkline ──────────────────────────────────────────
const Sparkline = ({ data, color = colors.accent, h = 48, w = 120 }) => {
  const max = Math.max(...data), min = Math.min(...data);
  const range = max - min || 1;
  const pts = data.map((v, i) =>
    `${(i / (data.length - 1)) * w},${h - ((v - min) / range) * (h - 6) - 3}`
  ).join(" ");
  return (
    <svg width={w} height={h} style={{ overflow: "visible" }}>
      <polyline points={pts} fill="none" stroke={color} strokeWidth={1.5} strokeLinejoin="round" />
      <circle cx={(w)} cy={h - (((data[data.length-1]) - min) / range) * (h-6) - 3}
        r={3} fill={color} />
    </svg>
  );
};

// ── Donut chart ─────────────────────────────────────────────
const Donut = ({ pct, color = colors.accent, size = 64 }) => {
  const r = 24, circ = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64">
      <circle cx={32} cy={32} r={r} fill="none" stroke={colors.border} strokeWidth={6} />
      <circle cx={32} cy={32} r={r} fill="none" stroke={color} strokeWidth={6}
        strokeDasharray={`${pct / 100 * circ} ${circ}`}
        strokeLinecap="round"
        transform="rotate(-90 32 32)" />
      <text x={32} y={36} textAnchor="middle" fill={color}
        fontSize={13} fontFamily="DM Mono, monospace">{pct}%</text>
    </svg>
  );
};

// ══════════════════════════════════════════════════════════
//  SCREENS
// ══════════════════════════════════════════════════════════

function ScreenDashboard({ navigate }) {
  const [period, setPeriod] = useState("7d");
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <div style={{ fontSize: 22, fontWeight: 700, color: colors.text, fontFamily: "Fraunces, Georgia, serif", letterSpacing: "-0.02em" }}>
            Bom dia, Lucas
          </div>
          <Label>Terça, 03 de março · 2026</Label>
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          {["7d", "30d", "3m"].map(p => (
            <Pill key={p} label={p} active={period === p} onClick={() => setPeriod(p)} />
          ))}
        </div>
      </div>

      {/* Quick log strip */}
      <div style={{ background: colors.accentSoft, border: `1px solid ${colors.accentMid}`, borderRadius: 12, padding: "12px 16px", display: "flex", alignItems: "center", gap: 12 }}>
        <div style={{ width: 8, height: 8, borderRadius: "50%", background: colors.accent }} />
        <span style={{ color: colors.accent, fontSize: 13, flex: 1, fontFamily: "Fraunces, Georgia, serif" }}>
          Formulário Diário ainda não respondido hoje
        </span>
        <button onClick={() => navigate("Formulários")} style={{
          background: colors.accent, color: "#0e0e0f", border: "none",
          borderRadius: 8, padding: "6px 14px", fontSize: 12,
          fontFamily: "'DM Mono', monospace", cursor: "pointer", fontWeight: 600,
        }}>Responder →</button>
      </div>

      {/* Dashboard grid */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>

        {/* Widget: Streak */}
        <Card style={{ gridColumn: "1" }}>
          <Label>Streak ativo</Label>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 8, marginTop: 8 }}>
            <span style={{ fontSize: 40, fontFamily: "Fraunces, Georgia, serif", color: colors.accent, lineHeight: 1 }}>14</span>
            <span style={{ color: colors.textMuted, fontSize: 13, marginBottom: 6 }}>dias</span>
          </div>
          <div style={{ display: "flex", gap: 4, marginTop: 10 }}>
            {[1,1,1,1,0,1,1,1,1,1,0,1,1,1].map((v, i) => (
              <div key={i} style={{ width: 14, height: 14, borderRadius: 3, background: v ? colors.accent : colors.border }} />
            ))}
          </div>
        </Card>

        {/* Widget: Total logs */}
        <Card style={{ gridColumn: "2" }}>
          <Label>Total de logs</Label>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginTop: 8 }}>
            <span style={{ fontSize: 40, fontFamily: "Fraunces, Georgia, serif", color: colors.text, lineHeight: 1 }}>284</span>
            <Sparkline data={[12,18,14,22,19,28,24,30,26,35,28,38,32,42]} />
          </div>
          <div style={{ display: "flex", gap: 6, marginTop: 10 }}>
            <Tag color={colors.green}>↑ 18% vs período anterior</Tag>
          </div>
        </Card>

        {/* Widget: Leitura */}
        <Card>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div>
              <Label>Leitura · páginas</Label>
              <div style={{ fontSize: 28, fontFamily: "Fraunces, Georgia, serif", color: colors.text, marginTop: 6, lineHeight: 1 }}>342</div>
              <div style={{ color: colors.textMuted, fontSize: 12, marginTop: 4 }}>páginas nos últimos {period}</div>
            </div>
            <Tag color={colors.blue}>Bar</Tag>
          </div>
          <div style={{ marginTop: 12 }}>
            <MiniBar data={[20,35,15,48,30,42,55,38,60,45,70,52,65,80]} color={colors.blue} />
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 8 }}>
            <Label>meta: 30 pág/dia</Label>
            <Label color={colors.green}>✓ 6 de 7 dias</Label>
          </div>
        </Card>

        {/* Widget: Sono */}
        <Card>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div>
              <Label>Sono · horas</Label>
              <div style={{ fontSize: 28, fontFamily: "Fraunces, Georgia, serif", color: colors.text, marginTop: 6, lineHeight: 1 }}>7.2</div>
              <div style={{ color: colors.textMuted, fontSize: 12, marginTop: 4 }}>média dos últimos {period}</div>
            </div>
            <Tag color={colors.purple}>Line</Tag>
          </div>
          <div style={{ marginTop: 12 }}>
            <Sparkline data={[6.5,7,8,6,7.5,7,8.5,6.5,7,7.5,8,7,6.5,7.2]} w={160} h={48} color={colors.purple} />
          </div>
        </Card>

        {/* Widget: Exercício — donut */}
        <Card>
          <Label>Exercício · dias ativos</Label>
          <div style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 10 }}>
            <Donut pct={71} color={colors.green} />
            <div>
              <div style={{ fontSize: 20, fontFamily: "Fraunces, Georgia, serif", color: colors.text }}>5 de 7</div>
              <div style={{ color: colors.textMuted, fontSize: 12, marginTop: 2 }}>dias esta semana</div>
              <Tag color={colors.green} style={{ marginTop: 6 }}>↑ vs semana ant.</Tag>
            </div>
          </div>
        </Card>

        {/* Widget: Add slot */}
        <Card onClick={() => {}} style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: 100, borderStyle: "dashed", opacity: 0.6 }}>
          <div style={{ fontSize: 24, color: colors.textFaint }}>+</div>
          <Label>Adicionar widget</Label>
        </Card>
      </div>

      {/* Recent logs */}
      <div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
          <Label size={11}>Logs recentes</Label>
          <Label color={colors.accent} size={10} style={{ cursor: "pointer" }}>ver todos →</Label>
        </div>
        {[
          { event: "Leitura", time: "há 2h", props: ["48 páginas", "35 min"], color: colors.blue },
          { event: "Exercício", time: "há 5h", props: ["Musculação", "60 min", "Peito/Tríceps"], color: colors.green },
          { event: "Meditação", time: "ontem", props: ["10 min"], color: colors.purple },
        ].map((log, i) => (
          <div key={i} style={{
            display: "flex", alignItems: "center", gap: 12,
            padding: "10px 0",
            borderBottom: `1px solid ${colors.border}`,
          }}>
            <div style={{ width: 8, height: 8, borderRadius: "50%", background: log.color, flexShrink: 0 }} />
            <div style={{ flex: 1 }}>
              <div style={{ color: colors.text, fontSize: 14, fontWeight: 600 }}>{log.event}</div>
              <div style={{ display: "flex", gap: 6, marginTop: 4, flexWrap: "wrap" }}>
                {log.props.map((p, j) => <Tag key={j} color={log.color}>{p}</Tag>)}
              </div>
            </div>
            <Label>{log.time}</Label>
          </div>
        ))}
      </div>
    </div>
  );
}

function ScreenLogEvento({ navigate }) {
  const [selected, setSelected] = useState(null);
  const events = [
    { name: "Leitura", color: colors.blue, icon: "📖", fields: ["Páginas lidas*", "Tempo (min)", "Livro"] },
    { name: "Exercício", color: colors.green, icon: "🏋️", fields: ["Modalidade*", "Duração (min)*", "Grupos musculares", "Observações"] },
    { name: "Sono", color: colors.purple, icon: "🌙", fields: ["Horas dormidas*", "Qualidade (1-5)", "Hora de dormir"] },
    { name: "Meditação", color: colors.accent, icon: "🧘", fields: ["Duração (min)*", "Técnica", "Humor pós"] },
    { name: "Alimentação", color: colors.red, icon: "🥗", fields: ["Refeição*", "Calorias", "Proteínas (g)", "Qualidade (1-5)"] },
  ];
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div>
        <div style={{ fontSize: 20, fontWeight: 700, color: colors.text, fontFamily: "Fraunces, Georgia, serif" }}>Logar Evento</div>
        <Label>Selecione o evento para registrar</Label>
      </div>

      {!selected ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {events.map(ev => (
            <Card key={ev.name} onClick={() => setSelected(ev)} style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <span style={{ fontSize: 22 }}>{ev.icon}</span>
              <div style={{ flex: 1 }}>
                <div style={{ color: colors.text, fontWeight: 600, fontSize: 15 }}>{ev.name}</div>
                <Label>{ev.fields.length} campos · {ev.fields.filter(f => f.includes("*")).length} obrigatórios</Label>
              </div>
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: ev.color }} />
            </Card>
          ))}
          <Card style={{ borderStyle: "dashed", display: "flex", alignItems: "center", gap: 14, opacity: 0.6 }} onClick={() => navigate("Novo Evento")}>
            <span style={{ fontSize: 22, color: colors.textFaint }}>＋</span>
            <Label>Criar novo evento</Label>
          </Card>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <button onClick={() => setSelected(null)} style={{ background: "none", border: "none", color: colors.textMuted, cursor: "pointer", fontSize: 18 }}>←</button>
            <span style={{ fontSize: 20 }}>{selected.icon}</span>
            <span style={{ color: colors.text, fontWeight: 700, fontSize: 18, fontFamily: "Fraunces, Georgia, serif" }}>{selected.name}</span>
          </div>

          {selected.fields.map((field, i) => {
            const required = field.includes("*");
            const label = field.replace("*", "");
            return (
              <div key={i}>
                <div style={{ display: "flex", gap: 6, alignItems: "center", marginBottom: 6 }}>
                  <Label size={11} color={colors.textMuted}>{label}</Label>
                  {required && <Tag color={colors.accent}>obrigatório</Tag>}
                </div>
                <input placeholder={`${label}...`} style={{
                  width: "100%", background: colors.surfaceHover,
                  border: `1px solid ${colors.border}`,
                  borderRadius: 8, padding: "10px 14px",
                  color: colors.text, fontSize: 14,
                  fontFamily: "'DM Mono', monospace",
                  boxSizing: "border-box",
                  outline: "none",
                }} />
              </div>
            );
          })}

          <div>
            <Label size={11} color={colors.textMuted}>Data / Hora</Label>
            <div style={{ marginTop: 6, display: "flex", gap: 8 }}>
              {["Agora", "Ontem", "Personalizado"].map(opt => (
                <Pill key={opt} label={opt} active={opt === "Agora"} onClick={() => {}} />
              ))}
            </div>
          </div>

          <button style={{
            marginTop: 8, background: colors.accent, color: "#0e0e0f",
            border: "none", borderRadius: 10, padding: "14px",
            fontSize: 14, fontWeight: 700, fontFamily: "Fraunces, Georgia, serif",
            cursor: "pointer", letterSpacing: "0.02em",
          }}>Salvar log</button>
        </div>
      )}
    </div>
  );
}

function ScreenEventos({ navigate }) {
  const events = [
    { name: "Leitura", color: colors.blue, icon: "📖", fields: 3, logs: 42, lastLog: "hoje" },
    { name: "Exercício", color: colors.green, icon: "🏋️", fields: 4, logs: 38, lastLog: "hoje" },
    { name: "Sono", color: colors.purple, icon: "🌙", fields: 3, logs: 60, lastLog: "ontem" },
    { name: "Meditação", color: colors.accent, icon: "🧘", fields: 3, logs: 25, lastLog: "3 dias atrás" },
    { name: "Alimentação", color: colors.red, icon: "🥗", fields: 4, logs: 18, lastLog: "2 dias atrás" },
  ];
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <div style={{ fontSize: 20, fontWeight: 700, color: colors.text, fontFamily: "Fraunces, Georgia, serif" }}>Meus Eventos</div>
          <Label>{events.length} eventos criados</Label>
        </div>
        <button onClick={() => navigate("Novo Evento")} style={{
          background: colors.accent, color: "#0e0e0f", border: "none",
          borderRadius: 8, padding: "8px 14px", fontSize: 12,
          fontFamily: "'DM Mono', monospace", cursor: "pointer", fontWeight: 600,
        }}>+ Novo</button>
      </div>

      {events.map(ev => (
        <Card key={ev.name} onClick={() => {}}>
          <div style={{ display: "flex", alignItems: "flex-start", gap: 14 }}>
            <div style={{
              width: 40, height: 40, borderRadius: 10,
              background: ev.color + "22", border: `1px solid ${ev.color}44`,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 18, flexShrink: 0,
            }}>{ev.icon}</div>
            <div style={{ flex: 1 }}>
              <div style={{ color: colors.text, fontWeight: 600, fontSize: 15 }}>{ev.name}</div>
              <div style={{ display: "flex", gap: 8, marginTop: 6, flexWrap: "wrap" }}>
                <Tag color={ev.color}>{ev.fields} campos</Tag>
                <Tag color={colors.textMuted}>{ev.logs} logs</Tag>
                <Tag color={colors.textFaint}>último: {ev.lastLog}</Tag>
              </div>
            </div>
            <button style={{ background: "none", border: "none", color: colors.textFaint, cursor: "pointer", fontSize: 16 }}>⋯</button>
          </div>
          {/* Inline mini stats */}
          <div style={{ marginTop: 12, paddingTop: 12, borderTop: `1px solid ${colors.border}` }}>
            <MiniBar data={[3,5,2,6,4,7,5,8,6,9,7,8,6,7]} color={ev.color} height={32} />
          </div>
        </Card>
      ))}
    </div>
  );
}

function ScreenFormularios({ navigate }) {
  const forms = [
    {
      name: "Check-in Diário",
      icon: "📋",
      events: ["Sono", "Humor", "Exercício", "Leitura"],
      streak: 14,
      lastAnswered: "ontem",
    },
    {
      name: "Treino",
      icon: "💪",
      events: ["Exercício", "Hidratação", "Suplementos"],
      streak: 8,
      lastAnswered: "hoje",
    },
    {
      name: "Review Semanal",
      icon: "🔍",
      events: ["Produtividade", "Leitura", "Metas semanais"],
      streak: 3,
      lastAnswered: "há 6 dias",
    },
  ];
  const [answering, setAnswering] = useState(null);

  if (answering !== null) {
    const form = forms[answering];
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <button onClick={() => setAnswering(null)} style={{ background: "none", border: "none", color: colors.textMuted, cursor: "pointer", fontSize: 18 }}>←</button>
          <div>
            <div style={{ color: colors.text, fontWeight: 700, fontSize: 18, fontFamily: "Fraunces, Georgia, serif" }}>{form.icon} {form.name}</div>
            <Label>{form.events.length} eventos</Label>
          </div>
        </div>

        {/* Progress bar */}
        <div style={{ height: 4, background: colors.border, borderRadius: 2 }}>
          <div style={{ height: 4, background: colors.accent, borderRadius: 2, width: "33%" }} />
        </div>
        <Label>1 de {form.events.length} eventos</Label>

        {form.events.map((ev, i) => (
          <Card key={ev} style={{ opacity: i === 0 ? 1 : 0.4 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
              <div style={{ color: colors.text, fontWeight: 600, fontSize: 14 }}>{ev}</div>
              {i === 0 ? <Tag color={colors.accent}>Em andamento</Tag> : <Tag color={colors.textFaint}>Aguardando</Tag>}
            </div>
            {i === 0 && (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <input placeholder="Horas dormidas..." style={{
                  background: colors.surfaceHover, border: `1px solid ${colors.border}`,
                  borderRadius: 8, padding: "10px 14px", color: colors.text,
                  fontSize: 14, fontFamily: "'DM Mono', monospace", width: "100%", boxSizing: "border-box", outline: "none",
                }} />
                <div style={{ display: "flex", gap: 6 }}>
                  {[1,2,3,4,5].map(n => (
                    <div key={n} style={{
                      flex: 1, padding: "8px 0", textAlign: "center",
                      background: n === 4 ? colors.accent : colors.surfaceHover,
                      color: n === 4 ? "#0e0e0f" : colors.textMuted,
                      borderRadius: 8, cursor: "pointer",
                      fontFamily: "'DM Mono', monospace", fontSize: 13,
                    }}>{n}</div>
                  ))}
                </div>
              </div>
            )}
          </Card>
        ))}
        <button style={{
          background: colors.accent, color: "#0e0e0f", border: "none",
          borderRadius: 10, padding: "14px", fontSize: 14, fontWeight: 700,
          fontFamily: "Fraunces, Georgia, serif", cursor: "pointer",
        }}>Próximo →</button>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <div style={{ fontSize: 20, fontWeight: 700, color: colors.text, fontFamily: "Fraunces, Georgia, serif" }}>Formulários</div>
          <Label>Responda múltiplos eventos de uma vez</Label>
        </div>
        <button onClick={() => navigate("Novo Formulário")} style={{
          background: colors.accent, color: "#0e0e0f", border: "none",
          borderRadius: 8, padding: "8px 14px", fontSize: 12,
          fontFamily: "'DM Mono', monospace", cursor: "pointer", fontWeight: 600,
        }}>+ Novo</button>
      </div>

      {forms.map((form, i) => (
        <Card key={form.name}>
          <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
            <span style={{ fontSize: 24 }}>{form.icon}</span>
            <div style={{ flex: 1 }}>
              <div style={{ color: colors.text, fontWeight: 600, fontSize: 15 }}>{form.name}</div>
              <div style={{ display: "flex", gap: 6, marginTop: 6, flexWrap: "wrap" }}>
                {form.events.map(ev => <Tag key={ev} color={colors.textMuted}>{ev}</Tag>)}
              </div>
              <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                <Tag color={colors.accent}>🔥 {form.streak} dias</Tag>
                <Tag color={colors.textFaint}>último: {form.lastAnswered}</Tag>
              </div>
            </div>
          </div>
          <button onClick={() => setAnswering(i)} style={{
            marginTop: 14, width: "100%", background: "transparent",
            border: `1px solid ${colors.accent}`, borderRadius: 8,
            color: colors.accent, padding: "10px", fontSize: 13,
            fontFamily: "Fraunces, Georgia, serif", cursor: "pointer",
          }}>Responder agora →</button>
        </Card>
      ))}
    </div>
  );
}

function ScreenNovoEvento({ navigate }) {
  const types = ["Número", "Texto", "Seletor", "Escala 1-5", "Sim/Não", "Hora", "Data"];
  const [fields, setFields] = useState([{ label: "", type: "Número", required: true }]);
  const addField = () => setFields([...fields, { label: "", type: "Texto", required: false }]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <button onClick={() => navigate("Eventos")} style={{ background: "none", border: "none", color: colors.textMuted, cursor: "pointer", fontSize: 18 }}>←</button>
        <div>
          <div style={{ fontSize: 20, fontWeight: 700, color: colors.text, fontFamily: "Fraunces, Georgia, serif" }}>Novo Evento</div>
          <Label>Defina nome e propriedades</Label>
        </div>
      </div>

      <Card>
        <Label size={11}>Nome do evento</Label>
        <input placeholder="ex: Leitura, Treino, Humor..." style={{
          marginTop: 8, width: "100%", background: colors.surfaceHover,
          border: `1px solid ${colors.border}`, borderRadius: 8,
          padding: "12px 14px", color: colors.text, fontSize: 15,
          fontFamily: "Fraunces, Georgia, serif", boxSizing: "border-box", outline: "none",
        }} />
        <div style={{ marginTop: 14 }}>
          <Label size={11}>Ícone</Label>
          <div style={{ display: "flex", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
            {["📖","🏋️","🌙","🧘","🥗","💊","🎯","💻","🎵","✏️","🚶","🚗"].map(ic => (
              <div key={ic} style={{
                width: 36, height: 36, borderRadius: 8,
                background: ic === "📖" ? colors.accentSoft : colors.surfaceHover,
                border: `1px solid ${ic === "📖" ? colors.accent : colors.border}`,
                display: "flex", alignItems: "center", justifyContent: "center",
                cursor: "pointer", fontSize: 18,
              }}>{ic}</div>
            ))}
          </div>
        </div>
      </Card>

      <div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
          <Label size={11}>Propriedades ({fields.length})</Label>
          <button onClick={addField} style={{
            background: "none", border: `1px solid ${colors.border}`,
            borderRadius: 6, color: colors.textMuted, padding: "4px 10px",
            fontSize: 12, cursor: "pointer", fontFamily: "'DM Mono', monospace",
          }}>+ campo</button>
        </div>

        {fields.map((field, i) => (
          <Card key={i} style={{ marginBottom: 8 }}>
            <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
              <input placeholder="Nome do campo..." style={{
                flex: 1, background: colors.surfaceHover,
                border: `1px solid ${colors.border}`, borderRadius: 8,
                padding: "8px 12px", color: colors.text, fontSize: 13,
                fontFamily: "'DM Mono', monospace", outline: "none",
              }} />
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <Label>obrig.</Label>
                <div style={{
                  width: 32, height: 18, borderRadius: 9,
                  background: field.required ? colors.accent : colors.border,
                  cursor: "pointer",
                  display: "flex", alignItems: "center",
                  padding: "0 2px",
                }} onClick={() => {
                  const f = [...fields];
                  f[i].required = !f[i].required;
                  setFields(f);
                }}>
                  <div style={{
                    width: 14, height: 14, borderRadius: "50%",
                    background: "#fff",
                    transform: field.required ? "translateX(14px)" : "none",
                    transition: "transform 0.15s",
                  }} />
                </div>
              </div>
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {types.map(t => (
                <Pill key={t} label={t} active={field.type === t} onClick={() => {
                  const f = [...fields]; f[i].type = t; setFields(f);
                }} />
              ))}
            </div>
          </Card>
        ))}
      </div>

      <button style={{
        background: colors.accent, color: "#0e0e0f", border: "none",
        borderRadius: 10, padding: "14px", fontSize: 14, fontWeight: 700,
        fontFamily: "Fraunces, Georgia, serif", cursor: "pointer",
      }}>Criar evento</button>
    </div>
  );
}

function ScreenNovoFormulario({ navigate }) {
  const allEvents = ["Leitura","Exercício","Sono","Meditação","Alimentação","Humor","Hidratação","Produtividade"];
  const [selected, setSelected] = useState(["Sono","Exercício","Leitura"]);
  const toggle = (ev) => setSelected(s => s.includes(ev) ? s.filter(e => e !== ev) : [...s, ev]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <button onClick={() => navigate("Formulários")} style={{ background: "none", border: "none", color: colors.textMuted, cursor: "pointer", fontSize: 18 }}>←</button>
        <div>
          <div style={{ fontSize: 20, fontWeight: 700, color: colors.text, fontFamily: "Fraunces, Georgia, serif" }}>Novo Formulário</div>
          <Label>Agrupe eventos para responder juntos</Label>
        </div>
      </div>

      <Card>
        <Label size={11}>Nome do formulário</Label>
        <input placeholder="ex: Check-in Diário..." style={{
          marginTop: 8, width: "100%", background: colors.surfaceHover,
          border: `1px solid ${colors.border}`, borderRadius: 8,
          padding: "12px 14px", color: colors.text, fontSize: 15,
          fontFamily: "Fraunces, Georgia, serif", boxSizing: "border-box", outline: "none",
        }} />
      </Card>

      <Card>
        <Label size={11}>Frequência / lembrete</Label>
        <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
          {["Diário","Semanal","A cada 2 dias","Sem lembrete"].map((opt, i) => (
            <Pill key={opt} label={opt} active={i === 0} onClick={() => {}} />
          ))}
        </div>
      </Card>

      <div>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
          <Label size={11}>Eventos incluídos ({selected.length})</Label>
          <Label color={colors.accent} size={10}>drag para reordenar</Label>
        </div>

        {allEvents.map(ev => (
          <div key={ev} onClick={() => toggle(ev)} style={{
            display: "flex", alignItems: "center", gap: 12,
            padding: "10px 12px", borderRadius: 8,
            background: selected.includes(ev) ? colors.accentSoft : "transparent",
            border: `1px solid ${selected.includes(ev) ? colors.accentMid : "transparent"}`,
            marginBottom: 6, cursor: "pointer", transition: "all 0.15s",
          }}>
            <div style={{
              width: 18, height: 18, borderRadius: 4,
              border: `2px solid ${selected.includes(ev) ? colors.accent : colors.border}`,
              background: selected.includes(ev) ? colors.accent : "transparent",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 11, color: "#0e0e0f", flexShrink: 0,
            }}>{selected.includes(ev) ? "✓" : ""}</div>
            <span style={{ color: selected.includes(ev) ? colors.accent : colors.textMuted, fontSize: 14 }}>{ev}</span>
            {selected.includes(ev) && (
              <Tag color={colors.accent} style={{ marginLeft: "auto" }}>#{selected.indexOf(ev) + 1}</Tag>
            )}
          </div>
        ))}
      </div>

      <button style={{
        background: colors.accent, color: "#0e0e0f", border: "none",
        borderRadius: 10, padding: "14px", fontSize: 14, fontWeight: 700,
        fontFamily: "Fraunces, Georgia, serif", cursor: "pointer",
      }}>Criar formulário</button>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
//  SHELL
// ══════════════════════════════════════════════════════════

const navItems = [
  { label: "Dashboard", icon: "◈" },
  { label: "Log Evento", icon: "＋" },
  { label: "Formulários", icon: "▤" },
  { label: "Eventos", icon: "◉" },
];

export default function MeBetterSpec() {
  const [active, setActive] = useState("Dashboard");
  const [showAnnotations, setShowAnnotations] = useState(true);

  const navigate = (screen) => setActive(screen);

  const renderScreen = () => {
    switch (active) {
      case "Dashboard": return <ScreenDashboard navigate={navigate} />;
      case "Log Evento": return <ScreenLogEvento navigate={navigate} />;
      case "Formulários": return <ScreenFormularios navigate={navigate} />;
      case "Eventos": return <ScreenEventos navigate={navigate} />;
      case "Novo Evento": return <ScreenNovoEvento navigate={navigate} />;
      case "Novo Formulário": return <ScreenNovoFormulario navigate={navigate} />;
      default: return null;
    }
  };

  return (
    <div style={{
      background: "#08080a",
      minHeight: "100vh",
      fontFamily: "'DM Mono', monospace",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      padding: "24px 16px 32px",
    }}>
      <link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,wght@0,400;0,700;1,400&family=DM+Mono:wght@300;400;500&display=swap" rel="stylesheet" />

      {/* Top label */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
        <div style={{ color: colors.accent, fontSize: 18, fontFamily: "Fraunces, Georgia, serif", fontWeight: 700, letterSpacing: "0.04em" }}>
          MeBetter
        </div>
        <Label>· especificação UI/UX interativa</Label>
        <button onClick={() => setShowAnnotations(a => !a)} style={{
          background: showAnnotations ? colors.accentSoft : "transparent",
          border: `1px solid ${colors.border}`,
          borderRadius: 6, color: colors.textMuted,
          padding: "3px 10px", fontSize: 11,
          fontFamily: "'DM Mono', monospace", cursor: "pointer",
          letterSpacing: "0.06em",
        }}>
          {showAnnotations ? "ocultar" : "mostrar"} anotações
        </button>
      </div>

      <div style={{ display: "flex", gap: 24, alignItems: "flex-start", width: "100%", maxWidth: 900 }}>

        {/* Navigation sidebar (screens list) */}
        <div style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 150 }}>
          <Label size={9} color={colors.textFaint} style={{ marginBottom: 6 }}>TELAS</Label>
          {screens.map(s => (
            <button key={s} onClick={() => setActive(s)} style={{
              background: active === s ? colors.accentSoft : "transparent",
              border: `1px solid ${active === s ? colors.accentMid : "transparent"}`,
              borderRadius: 6, color: active === s ? colors.accent : colors.textMuted,
              padding: "7px 12px", fontSize: 12, textAlign: "left",
              fontFamily: "'DM Mono', monospace", cursor: "pointer",
              transition: "all 0.12s",
            }}>{s}</button>
          ))}
        </div>

        {/* Phone mockup */}
        <div style={{
          width: 360,
          background: colors.bg,
          borderRadius: 36,
          border: `2px solid ${colors.border}`,
          overflow: "hidden",
          boxShadow: "0 0 0 8px #111113, 0 32px 64px #00000088",
          flexShrink: 0,
          position: "relative",
        }}>
          {/* Status bar */}
          <div style={{
            background: colors.bg,
            padding: "12px 24px 8px",
            display: "flex", justifyContent: "space-between", alignItems: "center",
          }}>
            <Label size={11} color={colors.textMuted}>9:41</Label>
            <div style={{ width: 80, height: 24, background: "#0e0e0f", borderRadius: 12, border: `1px solid ${colors.border}` }} />
            <Label size={11} color={colors.textMuted}>●●●</Label>
          </div>

          {/* Screen content */}
          <div style={{
            padding: "8px 20px 100px",
            minHeight: 600,
            maxHeight: 680,
            overflowY: "auto",
          }}>
            {renderScreen()}
          </div>

          {/* Bottom nav */}
          <div style={{
            position: "absolute", bottom: 0, left: 0, right: 0,
            background: colors.surface,
            borderTop: `1px solid ${colors.border}`,
            display: "flex", justifyContent: "space-around",
            padding: "12px 0 20px",
          }}>
            {navItems.map(item => (
              <button key={item.label} onClick={() => setActive(item.label)} style={{
                background: "none", border: "none", cursor: "pointer",
                display: "flex", flexDirection: "column", alignItems: "center", gap: 4,
              }}>
                <span style={{
                  fontSize: 20,
                  color: active === item.label ? colors.accent : colors.textFaint,
                }}>{item.icon}</span>
                <Label size={9} color={active === item.label ? colors.accent : colors.textFaint}>
                  {item.label}
                </Label>
              </button>
            ))}
          </div>
        </div>

        {/* Annotations panel */}
        {showAnnotations && (
          <div style={{ flex: 1, minWidth: 220 }}>
            <Label size={9} color={colors.textFaint} style={{ display: "block", marginBottom: 10 }}>ANOTAÇÕES · {active.toUpperCase()}</Label>

            {active === "Dashboard" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <AnnotationCard title="Dashboard modular" color={colors.accent}>
                  Cada card é um widget independente. O usuário escolhe o que mostrar em cada slot, o tipo de gráfico (bar, line, donut, heatmap) e o evento/métrica.
                </AnnotationCard>
                <AnnotationCard title="Quick-log banner" color={colors.green}>
                  Banner contextual aparece quando formulários ou eventos frequentes não foram respondidos no dia. Call-to-action direto.
                </AnnotationCard>
                <AnnotationCard title="Streaks e progresso" color={colors.blue}>
                  Streak visual com quadradinhos por dia. Motiva consistência sem ser punitivo.
                </AnnotationCard>
                <AnnotationCard title="Logs recentes" color={colors.purple}>
                  Feed cronológico com todos os eventos logados, com suas propriedades exibidas como tags coloridas.
                </AnnotationCard>
              </div>
            )}
            {active === "Log Evento" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <AnnotationCard title="Seleção de evento" color={colors.accent}>
                  Lista todos os eventos criados pelo usuário. Toque → abre o formulário daquele evento específico.
                </AnnotationCard>
                <AnnotationCard title="Campos dinâmicos" color={colors.blue}>
                  Cada campo tem tipo diferente: número, texto, seletor, escala. Tags indicam obrigatoriedade.
                </AnnotationCard>
                <AnnotationCard title="Data/Hora flexível" color={colors.green}>
                  Log não precisa ser feito em tempo real. "Agora", "Ontem" ou data personalizada.
                </AnnotationCard>
              </div>
            )}
            {active === "Eventos" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <AnnotationCard title="Visão geral" color={colors.accent}>
                  Cada evento mostra número de campos, total de logs e quando foi utilizado por último.
                </AnnotationCard>
                <AnnotationCard title="Mini-histograma" color={colors.blue}>
                  Dentro de cada card há um bar chart rápido dos últimos logs — padrão visual imediato.
                </AnnotationCard>
                <AnnotationCard title="Menu de ações" color={colors.green}>
                  ⋯ abre opções: editar, arquivar, ver todos os logs, duplicar.
                </AnnotationCard>
              </div>
            )}
            {active === "Formulários" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <AnnotationCard title="Resposta step-by-step" color={colors.accent}>
                  Ao responder, o formulário guia o usuário por cada evento em sequência. Barra de progresso no topo.
                </AnnotationCard>
                <AnnotationCard title="Streak de formulário" color={colors.green}>
                  Cada formulário tem seu próprio streak, incentivando consistência específica.
                </AnnotationCard>
              </div>
            )}
            {active === "Novo Evento" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <AnnotationCard title="Builder de propriedades" color={colors.accent}>
                  Usuário adiciona campos dinamicamente. Cada campo tem: nome, tipo (número/texto/seletor/escala/bool/hora/data) e flag de obrigatoriedade (toggle).
                </AnnotationCard>
                <AnnotationCard title="Tipos de campo" color={colors.blue}>
                  Número, Texto livre, Seletor (enum), Escala 1-5, Sim/Não, Hora, Data. Cada tipo gera input diferente na hora do log.
                </AnnotationCard>
              </div>
            )}
            {active === "Novo Formulário" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <AnnotationCard title="Seleção de eventos" color={colors.accent}>
                  Checkbox com todos os eventos existentes. A ordem selecionada define a sequência no formulário (badge #1, #2...).
                </AnnotationCard>
                <AnnotationCard title="Lembretes" color={colors.green}>
                  Frequência configura a recorrência do banner no dashboard e da notificação push.
                </AnnotationCard>
              </div>
            )}

            {/* Color system */}
            <div style={{ marginTop: 16 }}>
              <Label size={9} color={colors.textFaint} style={{ display: "block", marginBottom: 8 }}>SISTEMA DE CORES</Label>
              {[
                { color: colors.accent, label: "Âmbar · primário / ações" },
                { color: colors.blue, label: "Azul · eventos cognitivos" },
                { color: colors.green, label: "Verde · saúde / positivo" },
                { color: colors.purple, label: "Roxo · bem-estar / mental" },
                { color: colors.red, label: "Vermelho · alimentação / alerta" },
              ].map(({ color, label }) => (
                <div key={color} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                  <div style={{ width: 10, height: 10, borderRadius: "50%", background: color, flexShrink: 0 }} />
                  <Label size={10}>{label}</Label>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function AnnotationCard({ title, color, children }) {
  return (
    <div style={{
      background: colors.surface, border: `1px solid ${colors.border}`,
      borderLeft: `3px solid ${color}`,
      borderRadius: "0 8px 8px 0", padding: "10px 12px",
    }}>
      <div style={{ color, fontSize: 12, fontWeight: 600, marginBottom: 4 }}>{title}</div>
      <div style={{ color: colors.textMuted, fontSize: 11, lineHeight: 1.6 }}>{children}</div>
    </div>
  );
}