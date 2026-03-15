"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { Card, Label, Tag, Button, TextInput, PageHeader, Pill } from "@/components/ui";
import { exportAllEventsCsv, exportAllEventsJson } from "@/lib/actions/export";
import type { User } from "@supabase/supabase-js";

export default function ConfiguracoesPage() {
  const supabase = createClient();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Profile form
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  // Password form
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordMessage, setPasswordMessage] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [exportingType, setExportingType] = useState<"csv" | "json" | null>(null);
  const [exportMessage, setExportMessage] = useState<string | null>(null);

  const downloadText = (content: string, fileName: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = fileName;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  useEffect(() => {
    const getUser = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      setUser(user);
      setName(user?.user_metadata?.full_name ?? "");
      setLoading(false);
    };
    getUser();
  }, [supabase.auth]);

  const handleSaveProfile = async () => {
    setSaving(true);
    setSaveMessage(null);
    const { error } = await supabase.auth.updateUser({
      data: { full_name: name },
    });
    if (error) {
      setSaveMessage(`Erro: ${error.message}`);
    } else {
      setSaveMessage("Perfil atualizado com sucesso!");
    }
    setSaving(false);
  };

  const handleChangePassword = async () => {
    setPasswordError(null);
    setPasswordMessage(null);

    if (newPassword.length < 6) {
      setPasswordError("A senha deve ter pelo menos 6 caracteres.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("As senhas não coincidem.");
      return;
    }

    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });
    if (error) {
      setPasswordError(error.message);
    } else {
      setPasswordMessage("Senha alterada com sucesso!");
      setNewPassword("");
      setConfirmPassword("");
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  const handleExportAllCsv = async () => {
    setExportingType("csv");
    setExportMessage(null);
    const result = await exportAllEventsCsv();
    setExportingType(null);
    if ("error" in result) {
      setExportMessage(`Erro ao exportar CSV: ${result.error}`);
      return;
    }
    downloadText(result.content, result.fileName, "text/csv;charset=utf-8");
    setExportMessage("CSV global exportado com sucesso.");
  };

  const handleExportAllJson = async () => {
    setExportingType("json");
    setExportMessage(null);
    const result = await exportAllEventsJson();
    setExportingType(null);
    if ("error" in result) {
      setExportMessage(`Erro ao exportar JSON: ${result.error}`);
      return;
    }
    downloadText(result.content, result.fileName, "application/json;charset=utf-8");
    setExportMessage("JSON global exportado com sucesso.");
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Label>Carregando...</Label>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Configurações"
        subtitle="Gerencie seu perfil e preferências"
      />

      {/* Profile section */}
      <Card>
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-mb-accent/20 font-serif text-lg font-bold text-mb-accent">
            {name ? name[0].toUpperCase() : "?"}
          </div>
          <div>
            <div className="text-sm font-semibold text-mb-text">
              {name || "Sem nome"}
            </div>
            <Label>{user?.email}</Label>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <div>
            <Label size="sm" className="mb-1.5 block">
              Nome
            </Label>
            <TextInput
              placeholder="Seu nome..."
              value={name}
              onChange={setName}
            />
          </div>

          <div>
            <Label size="sm" className="mb-1.5 block">
              E-mail
            </Label>
            <div className="flex items-center gap-2 rounded-lg border border-mb-border bg-mb-surface-hover/50 px-3.5 py-2.5">
              <span className="font-mono text-sm text-mb-text-muted">
                {user?.email}
              </span>
              <Tag variant="faint">verificado</Tag>
            </div>
          </div>

          {saveMessage && (
            <div
              className={`rounded-lg border px-3 py-2 text-xs ${
                saveMessage.startsWith("Erro")
                  ? "border-mb-red/30 bg-mb-red/10 text-mb-red"
                  : "border-mb-green/30 bg-mb-green/10 text-mb-green"
              }`}
            >
              {saveMessage}
            </div>
          )}

          <Button
            onClick={handleSaveProfile}
            className={`w-full ${saving ? "opacity-60" : ""}`}
          >
            {saving ? "Salvando..." : "Salvar perfil"}
          </Button>
        </div>
      </Card>

      {/* Password section */}
      <Card>
        <Label size="sm" className="mb-3 block">
          Alterar senha
        </Label>
        <div className="flex flex-col gap-3">
          <div>
            <Label size="sm" className="mb-1.5 block">
              Nova senha
            </Label>
            <input
              type="password"
              placeholder="••••••••"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-lg border border-mb-border bg-mb-surface-hover px-3.5 py-2.5 font-mono text-sm text-mb-text outline-none transition-colors focus:border-mb-accent/50"
            />
          </div>
          <div>
            <Label size="sm" className="mb-1.5 block">
              Confirmar nova senha
            </Label>
            <input
              type="password"
              placeholder="••••••••"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full rounded-lg border border-mb-border bg-mb-surface-hover px-3.5 py-2.5 font-mono text-sm text-mb-text outline-none transition-colors focus:border-mb-accent/50"
            />
          </div>

          {passwordError && (
            <div className="rounded-lg border border-mb-red/30 bg-mb-red/10 px-3 py-2 text-xs text-mb-red">
              {passwordError}
            </div>
          )}
          {passwordMessage && (
            <div className="rounded-lg border border-mb-green/30 bg-mb-green/10 px-3 py-2 text-xs text-mb-green">
              {passwordMessage}
            </div>
          )}

          <Button onClick={handleChangePassword} variant="outline" className="w-full">
            Alterar senha
          </Button>
        </div>
      </Card>

      {/* Preferences section */}
      <Card>
        <Label size="sm" className="mb-3 block">
          Preferências
        </Label>
        <div className="flex flex-col gap-4">
          {/* Notification preference */}
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-mb-text">Notificações</div>
              <Label>Lembretes de formulários</Label>
            </div>
            <button
              className="flex h-[22px] w-10 cursor-pointer items-center rounded-full bg-mb-accent px-0.5 transition-colors"
              style={{ border: "none" }}
            >
              <div
                className="h-4 w-4 rounded-full bg-white transition-transform"
                style={{ transform: "translateX(18px)" }}
              />
            </button>
          </div>

          {/* Language */}
          <div>
            <div className="mb-2 text-sm text-mb-text">Idioma</div>
            <div className="flex gap-2">
              <Pill label="Português" active onClick={() => {}} />
              <Pill label="English" onClick={() => {}} />
            </div>
          </div>

          {/* Theme */}
          <div>
            <div className="mb-2 text-sm text-mb-text">Tema</div>
            <div className="flex gap-2">
              <Pill label="Escuro" active onClick={() => {}} />
              <Pill label="Claro" onClick={() => {}} />
              <Pill label="Sistema" onClick={() => {}} />
            </div>
          </div>
        </div>
      </Card>

      {/* Danger zone */}
      <Card>
        <Label size="sm" className="mb-3 block">
          Data & Export
        </Label>
        <div className="flex flex-col gap-2.5">
          <div className="text-sm text-mb-text-muted">
            Exporte dados para depuração local em CSV único ou JSON estruturado.
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={handleExportAllCsv} disabled={exportingType !== null}>
              {exportingType === "csv" ? "Exportando CSV..." : "Exportar todos (CSV)"}
            </Button>
            <Button variant="outline" onClick={handleExportAllJson} disabled={exportingType !== null}>
              {exportingType === "json" ? "Exportando JSON..." : "Exportar todos (JSON)"}
            </Button>
          </div>
          {exportMessage && (
            <div className={`rounded-lg border px-3 py-2 text-xs ${
              exportMessage.startsWith("Erro")
                ? "border-mb-red/30 bg-mb-red/10 text-mb-red"
                : "border-mb-green/30 bg-mb-green/10 text-mb-green"
            }`}>
              {exportMessage}
            </div>
          )}
        </div>
      </Card>

      {/* Danger zone */}
      <Card className="border-mb-red/20">
        <Label size="sm" className="mb-3 block !text-mb-red">
          Zona de perigo
        </Label>
        <div className="flex flex-col gap-3">
          <button
            onClick={handleLogout}
            className="w-full cursor-pointer rounded-lg border border-mb-border bg-transparent py-2.5 font-mono text-sm text-mb-text-muted transition-colors hover:border-mb-red/40 hover:text-mb-red"
          >
            Sair da conta
          </button>
          <button className="w-full cursor-pointer rounded-lg border border-mb-red/30 bg-transparent py-2.5 font-mono text-sm text-mb-red transition-colors hover:bg-mb-red/10">
            Excluir conta
          </button>
        </div>
      </Card>

      {/* App info */}
      <div className="pb-4 text-center">
        <Label className="!text-mb-text-faint">MeBetter v0.1.0</Label>
      </div>
    </div>
  );
}
