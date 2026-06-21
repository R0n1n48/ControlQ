"use client";

import { useMemo, useState } from "react";
import {
  Archive,
  Check,
  Clipboard,
  Copy,
  Eye,
  FilePlus2,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { EmptyState, Panel } from "@/components/panel";
import { StatusBadge } from "@/components/status-badge";
import type { AppBundle, AppPrompt, AppVariable } from "@/lib/types";
import { asJson, formatDate, maskSecret, parseJsonInput } from "@/lib/utils";

type TabKey = "overview" | "variables" | "prompts" | "settings";

const tabs: Array<{ key: TabKey; label: string }> = [
  { key: "overview", label: "Overview" },
  { key: "variables", label: "Environment Variables" },
  { key: "prompts", label: "Prompts" },
  { key: "settings", label: "App Settings" },
];

export function AppDetailClient({
  bundle,
  initialTab,
}: {
  bundle: AppBundle;
  initialTab: TabKey;
}) {
  const [tab, setTab] = useState<TabKey>(initialTab);
  const [variables, setVariables] = useState(bundle.variables);
  const [prompts, setPrompts] = useState(bundle.prompts);
  const [revealed, setRevealed] = useState<Record<string, string>>({});
  const [variableDraft, setVariableDraft] = useState<AppVariable | null>(null);
  const [promptDraft, setPromptDraft] = useState<AppPrompt | null>(null);
  const activeFlags = useMemo(
    () =>
      bundle.settings.find((setting) => setting.key === "feature_flags")?.value as
        | Record<string, boolean>
        | undefined,
    [bundle.settings],
  );

  async function saveVariable(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!variableDraft) return;

    const form = new FormData(event.currentTarget);
    const payload = {
      key: String(form.get("key") ?? ""),
      value: String(form.get("value") ?? ""),
      is_secret: form.get("is_secret") === "on",
      category: String(form.get("category") ?? "App Config"),
      environment: String(form.get("environment") ?? "production"),
      description: String(form.get("description") ?? "") || null,
    };
    const url = variableDraft.id
      ? `/api/apps/${bundle.app.id}/variables/${variableDraft.id}`
      : `/api/apps/${bundle.app.id}/variables`;
    const method = variableDraft.id ? "PUT" : "POST";
    const response = await fetch(url, {
      method,
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    const body = await response.json();
    if (!response.ok) {
      alert(body.error ?? "Could not save variable");
      return;
    }

    setVariables((current) =>
      variableDraft.id
        ? current.map((item) => (item.id === variableDraft.id ? body.data : item))
        : [body.data, ...current],
    );
    setVariableDraft(null);
  }

  async function revealVariable(variable: AppVariable) {
    if (!confirm(`Reveal the secret value for ${variable.key}?`)) return;
    const response = await fetch(
      `/api/apps/${bundle.app.id}/variables/${variable.id}/reveal`,
      { method: "POST" },
    );
    const body = await response.json();
    if (!response.ok) {
      alert(body.error ?? "Could not reveal variable");
      return;
    }
    setRevealed((current) => ({ ...current, [variable.id]: body.value }));
  }

  async function deleteVariable(variable: AppVariable) {
    if (!confirm(`Delete ${variable.key}? This writes an audit log entry.`)) return;
    const response = await fetch(
      `/api/apps/${bundle.app.id}/variables/${variable.id}`,
      { method: "DELETE" },
    );
    if (!response.ok) {
      const body = await response.json();
      alert(body.error ?? "Could not delete variable");
      return;
    }
    setVariables((current) => current.filter((item) => item.id !== variable.id));
  }

  async function savePrompt(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!promptDraft) return;

    const form = new FormData(event.currentTarget);
    let json_schema: unknown;
    try {
      json_schema = parseJsonInput(String(form.get("json_schema") ?? "{}"));
    } catch {
      alert("JSON schema must be valid JSON.");
      return;
    }

    const payload = {
      prompt_key: String(form.get("prompt_key") ?? ""),
      name: String(form.get("name") ?? ""),
      category: String(form.get("category") ?? ""),
      provider: String(form.get("provider") ?? "OpenAI"),
      model: String(form.get("model") ?? "GPT-5"),
      system_prompt: String(form.get("system_prompt") ?? ""),
      user_prompt_template: String(form.get("user_prompt_template") ?? ""),
      json_schema,
      version: Number(form.get("version") ?? 1),
      is_active: form.get("is_active") === "on",
    };
    const url = promptDraft.id
      ? `/api/apps/${bundle.app.id}/prompts/${promptDraft.id}`
      : `/api/apps/${bundle.app.id}/prompts`;
    const method = promptDraft.id ? "PUT" : "POST";
    const response = await fetch(url, {
      method,
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    const body = await response.json();
    if (!response.ok) {
      alert(body.error ?? "Could not save prompt");
      return;
    }

    setPrompts((current) =>
      promptDraft.id
        ? current.map((item) => (item.id === promptDraft.id ? body.data : item))
        : [body.data, ...current],
    );
    setPromptDraft(null);
  }

  async function archivePrompt(prompt: AppPrompt) {
    if (!confirm(`Archive ${prompt.name}?`)) return;
    const response = await fetch(
      `/api/apps/${bundle.app.id}/prompts/${prompt.id}/archive`,
      { method: "POST" },
    );
    if (!response.ok) {
      const body = await response.json();
      alert(body.error ?? "Could not archive prompt");
      return;
    }
    setPrompts((current) => current.filter((item) => item.id !== prompt.id));
  }

  function duplicatePrompt(prompt: AppPrompt) {
    setPromptDraft({
      ...prompt,
      id: "",
      name: `${prompt.name} Copy`,
      version: prompt.version + 1,
      is_active: false,
    });
  }

  function copy(value: string) {
    navigator.clipboard.writeText(value);
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-2 overflow-x-auto border-b border-zinc-200">
        {tabs.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={`h-10 shrink-0 border-b-2 px-3 text-sm font-medium ${
              tab === item.key
                ? "border-zinc-950 text-zinc-950"
                : "border-transparent text-zinc-500"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <div className="grid gap-4 xl:grid-cols-[1fr_360px]">
          <Panel title="Overview">
            <dl className="grid gap-4 p-4 sm:grid-cols-2">
              <Field label="App name" value={bundle.app.name} />
              <Field label="App key" value={bundle.app.app_key} mono />
              <Field label="Status" value={<StatusBadge value={bundle.app.status} />} />
              <Field
                label="Environment"
                value={<StatusBadge value={bundle.app.environment} />}
              />
              <Field label="Public URL" value={bundle.app.public_url ?? "Not set"} />
              <Field
                label="Database connection"
                value={<StatusBadge value="placeholder" />}
              />
              <Field
                label="Stripe status"
                value={<StatusBadge value={bundle.app.stripe_mode} />}
              />
              <Field label="Last updated" value={formatDate(bundle.app.updated_at)} />
            </dl>
          </Panel>
          <Panel title="Connector Readiness">
            <div className="space-y-3 p-4 text-sm">
              {[
                "CricketQ Supabase connector",
                "AthletiQ Supabase connector",
                "Stripe connector",
                "OpenAI prompt deployment connector",
              ].map((item) => (
                <div key={item} className="flex items-center justify-between gap-3">
                  <span>{item}</span>
                  <StatusBadge value="placeholder" />
                </div>
              ))}
            </div>
          </Panel>
        </div>
      )}

      {tab === "variables" && (
        <Panel
          title="Environment Variables"
          description="Secrets are masked until explicitly revealed and every write goes through the audit route."
          action={
            <button
              type="button"
              onClick={() =>
                setVariableDraft({
                  id: "",
                  app_id: bundle.app.id,
                  key: "",
                  value: "",
                  is_secret: true,
                  category: "App Config",
                  environment: bundle.app.environment,
                  description: "",
                  updated_by: null,
                  created_at: "",
                  updated_at: "",
                })
              }
              className="inline-flex h-9 items-center gap-2 rounded-md bg-zinc-950 px-3 text-sm font-semibold text-white"
            >
              <Plus className="size-4" aria-hidden />
              New variable
            </button>
          }
        >
          {variables.length === 0 ? (
            <EmptyState title="No variables" detail="Create variables per app and environment." />
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-zinc-200 text-sm">
                <thead className="bg-zinc-50 text-left text-xs uppercase text-zinc-500">
                  <tr>
                    <th className="px-4 py-3 font-medium">Key</th>
                    <th className="px-4 py-3 font-medium">Value</th>
                    <th className="px-4 py-3 font-medium">Category</th>
                    <th className="px-4 py-3 font-medium">Environment</th>
                    <th className="px-4 py-3 font-medium">Updated</th>
                    <th className="px-4 py-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200">
                  {variables.map((variable) => {
                    const value = variable.is_secret
                      ? revealed[variable.id] ?? maskSecret(variable.value)
                      : variable.value;
                    return (
                      <tr key={variable.id}>
                        <td className="whitespace-nowrap px-4 py-3 font-mono text-xs">
                          {variable.key}
                        </td>
                        <td className="max-w-80 truncate px-4 py-3 font-mono text-xs">
                          {value}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">{variable.category}</td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <StatusBadge value={variable.environment} />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-zinc-500">
                          {formatDate(variable.updated_at)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <div className="flex gap-1">
                            <IconButton title="Copy key" onClick={() => copy(variable.key)}>
                              <Clipboard className="size-4" />
                            </IconButton>
                            <IconButton title="Copy value" onClick={() => copy(value)}>
                              <Copy className="size-4" />
                            </IconButton>
                            {variable.is_secret && (
                              <IconButton
                                title="Reveal value"
                                onClick={() => revealVariable(variable)}
                              >
                                <Eye className="size-4" />
                              </IconButton>
                            )}
                            <IconButton
                              title="Edit variable"
                              onClick={() => setVariableDraft(variable)}
                            >
                              <Pencil className="size-4" />
                            </IconButton>
                            <IconButton
                              title="Delete variable"
                              onClick={() => deleteVariable(variable)}
                            >
                              <Trash2 className="size-4" />
                            </IconButton>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      )}

      {tab === "prompts" && (
        <div className="grid gap-4 xl:grid-cols-[1fr_360px]">
          <Panel
            title="Prompts"
            description="Manage prompt versions, active state, duplication, and archive workflow."
            action={
              <button
                type="button"
                onClick={() =>
                  setPromptDraft({
                    id: "",
                    app_id: bundle.app.id,
                    prompt_key: "",
                    name: "",
                    category: "",
                    provider: "OpenAI",
                    model: "GPT-5",
                    system_prompt: "",
                    user_prompt_template: "",
                    json_schema: { type: "object" },
                    version: 1,
                    is_active: false,
                    archived_at: null,
                    updated_by: null,
                    created_at: "",
                    updated_at: "",
                  })
                }
                className="inline-flex h-9 items-center gap-2 rounded-md bg-zinc-950 px-3 text-sm font-semibold text-white"
              >
                <FilePlus2 className="size-4" aria-hidden />
                New prompt
              </button>
            }
          >
            <div className="divide-y divide-zinc-200">
              {prompts.map((prompt) => (
                <div key={prompt.id} className="space-y-3 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-semibold text-zinc-950">
                          {prompt.name}
                        </h3>
                        {prompt.is_active && <StatusBadge value="active" />}
                        <StatusBadge value={`v${prompt.version}`} />
                      </div>
                      <p className="mt-1 font-mono text-xs text-zinc-500">
                        {prompt.prompt_key} / {prompt.category}
                      </p>
                    </div>
                    <div className="flex gap-1">
                      <IconButton title="Edit prompt" onClick={() => setPromptDraft(prompt)}>
                        <Pencil className="size-4" />
                      </IconButton>
                      <IconButton title="Duplicate prompt" onClick={() => duplicatePrompt(prompt)}>
                        <Copy className="size-4" />
                      </IconButton>
                      <IconButton title="Archive prompt" onClick={() => archivePrompt(prompt)}>
                        <Archive className="size-4" />
                      </IconButton>
                    </div>
                  </div>
                  <div className="grid gap-3 text-xs text-zinc-600 md:grid-cols-2">
                    <pre className="max-h-40 overflow-auto rounded-md bg-zinc-50 p-3">
                      {prompt.system_prompt}
                    </pre>
                    <pre className="max-h-40 overflow-auto rounded-md bg-zinc-50 p-3">
                      {prompt.user_prompt_template}
                    </pre>
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs text-zinc-500">
                    <span>{prompt.provider} {prompt.model}</span>
                    <span>Updated {formatDate(prompt.updated_at)}</span>
                    <span>Compare current to previous version placeholder</span>
                    <span>Version history placeholder</span>
                  </div>
                </div>
              ))}
              {prompts.length === 0 && (
                <EmptyState title="No prompts" detail="Create app-specific AI prompts here." />
              )}
            </div>
          </Panel>
          <Panel title="Test Prompt">
            <div className="space-y-3 p-4">
              <textarea
                className="min-h-40 w-full rounded-md border border-zinc-300 p-3 text-sm"
                placeholder="Prompt test payload placeholder"
              />
              <button className="inline-flex h-9 items-center gap-2 rounded-md border border-zinc-200 px-3 text-sm font-medium text-zinc-700">
                <Check className="size-4" aria-hidden />
                Test prompt placeholder
              </button>
            </div>
          </Panel>
        </div>
      )}

      {tab === "settings" && (
        <div className="grid gap-4 xl:grid-cols-[360px_1fr]">
          <Panel title="Feature Flags">
            <div className="space-y-2 p-4">
              {activeFlags ? (
                Object.entries(activeFlags).map(([key, value]) => (
                  <label
                    key={key}
                    className="flex items-center justify-between gap-3 rounded-md border border-zinc-200 px-3 py-2 text-sm"
                  >
                    <span>{key}</span>
                    <input type="checkbox" checked={value} readOnly className="size-4" />
                  </label>
                ))
              ) : (
                <EmptyState title="No feature flags" detail="Seed feature flags per app." />
              )}
            </div>
          </Panel>
          <Panel title="All Settings">
            <div className="divide-y divide-zinc-200">
              {bundle.settings.map((setting) => (
                <div key={setting.id} className="p-4">
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <p className="font-mono text-sm font-semibold">{setting.key}</p>
                    <StatusBadge value={setting.category} />
                  </div>
                  <pre className="max-h-72 overflow-auto rounded-md bg-zinc-50 p-3 text-xs">
                    {asJson(setting.value)}
                  </pre>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      )}

      {variableDraft && (
        <Drawer title={variableDraft.id ? "Edit Variable" : "Create Variable"} onClose={() => setVariableDraft(null)}>
          <form onSubmit={saveVariable} className="space-y-3">
            <Input name="key" label="Variable key" defaultValue={variableDraft.key} />
            <Input name="value" label="Variable value" defaultValue={variableDraft.value} />
            <Input name="category" label="Category" defaultValue={variableDraft.category} />
            <Select
              name="environment"
              label="Environment"
              defaultValue={variableDraft.environment}
              options={["production", "staging", "local"]}
            />
            <label className="flex items-center gap-2 text-sm">
              <input name="is_secret" type="checkbox" defaultChecked={variableDraft.is_secret} />
              Mask as secret
            </label>
            <TextArea
              name="description"
              label="Description"
              defaultValue={variableDraft.description ?? ""}
            />
            <button className="h-10 w-full rounded-md bg-zinc-950 text-sm font-semibold text-white">
              Save variable
            </button>
          </form>
        </Drawer>
      )}

      {promptDraft && (
        <Drawer title={promptDraft.id ? "Edit Prompt" : "Create Prompt"} onClose={() => setPromptDraft(null)}>
          <form onSubmit={savePrompt} className="space-y-3">
            <Input name="name" label="Prompt name" defaultValue={promptDraft.name} />
            <Input name="prompt_key" label="Prompt key" defaultValue={promptDraft.prompt_key} />
            <Input name="category" label="Discipline/category" defaultValue={promptDraft.category} />
            <Input name="provider" label="Provider" defaultValue={promptDraft.provider} />
            <Input name="model" label="Model" defaultValue={promptDraft.model} />
            <Input name="version" label="Version" type="number" defaultValue={String(promptDraft.version)} />
            <label className="flex items-center gap-2 text-sm">
              <input name="is_active" type="checkbox" defaultChecked={promptDraft.is_active} />
              Mark active
            </label>
            <TextArea name="system_prompt" label="System prompt" defaultValue={promptDraft.system_prompt} rows={6} />
            <TextArea name="user_prompt_template" label="User prompt template" defaultValue={promptDraft.user_prompt_template} rows={6} />
            <TextArea name="json_schema" label="JSON schema" defaultValue={asJson(promptDraft.json_schema)} rows={6} />
            <button className="h-10 w-full rounded-md bg-zinc-950 text-sm font-semibold text-white">
              Save prompt
            </button>
          </form>
        </Drawer>
      )}
    </div>
  );
}

function Field({
  label,
  value,
  mono,
}: {
  label: string;
  value: React.ReactNode;
  mono?: boolean;
}) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase text-zinc-500">{label}</dt>
      <dd className={`mt-1 text-sm text-zinc-950 ${mono ? "font-mono" : ""}`}>{value}</dd>
    </div>
  );
}

function IconButton({
  title,
  onClick,
  children,
}: {
  title: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className="inline-flex size-8 items-center justify-center rounded-md border border-zinc-200 text-zinc-600 hover:bg-zinc-100"
    >
      {children}
    </button>
  );
}

function Drawer({
  title,
  children,
  onClose,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 bg-zinc-950/30">
      <aside className="ml-auto flex h-full w-full max-w-xl flex-col overflow-y-auto bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-4">
          <h2 className="text-sm font-semibold">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-zinc-200 px-3 py-1.5 text-sm"
          >
            Close
          </button>
        </div>
        <div className="p-5">{children}</div>
      </aside>
    </div>
  );
}

function Input({
  label,
  name,
  defaultValue,
  type = "text",
}: {
  label: string;
  name: string;
  defaultValue: string;
  type?: string;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-zinc-700">{label}</span>
      <input
        name={name}
        type={type}
        defaultValue={defaultValue}
        className="mt-1 h-10 w-full rounded-md border border-zinc-300 px-3 text-sm"
      />
    </label>
  );
}

function Select({
  label,
  name,
  defaultValue,
  options,
}: {
  label: string;
  name: string;
  defaultValue: string;
  options: string[];
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-zinc-700">{label}</span>
      <select
        name={name}
        defaultValue={defaultValue}
        className="mt-1 h-10 w-full rounded-md border border-zinc-300 px-3 text-sm"
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}

function TextArea({
  label,
  name,
  defaultValue,
  rows = 3,
}: {
  label: string;
  name: string;
  defaultValue: string;
  rows?: number;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-zinc-700">{label}</span>
      <textarea
        name={name}
        defaultValue={defaultValue}
        rows={rows}
        className="mt-1 w-full rounded-md border border-zinc-300 p-3 text-sm"
      />
    </label>
  );
}
