"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import styles from "./page.module.css";
import { TriggerEntry } from "@/lib/store";

// ─── JSON Tree Renderer ───────────────────────────────────────────────────────

type JSONValue =
  | string
  | number
  | boolean
  | null
  | JSONValue[]
  | { [key: string]: JSONValue };

function getType(value: JSONValue): string {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  return typeof value;
}

function JSONNode({
  value,
  depth = 0,
  keyName,
}: {
  value: JSONValue;
  depth?: number;
  keyName?: string;
}) {
  const [collapsed, setCollapsed] = useState(depth > 2);
  const type = getType(value);

  const toggle = () => {
    if (type === "object" || type === "array") setCollapsed((c) => !c);
  };

  const isExpandable = type === "object" || type === "array";

  const renderValue = () => {
    if (type === "null") return <span className={styles.jsonNull}>null</span>;
    if (type === "boolean")
      return (
        <span className={styles.jsonBoolean}>{String(value as boolean)}</span>
      );
    if (type === "number")
      return <span className={styles.jsonNumber}>{String(value)}</span>;
    if (type === "string")
      return <span className={styles.jsonString}>&quot;{value as string}&quot;</span>;

    if (type === "array") {
      const arr = value as JSONValue[];
      if (arr.length === 0)
        return <span className={styles.jsonBracket}>[]</span>;
      if (collapsed)
        return (
          <span className={styles.jsonCollapsed} onClick={toggle}>
            [{" "}
            <span className={styles.jsonCount}>{arr.length} items</span> ]
          </span>
        );
      return (
        <span>
          <span className={styles.jsonBracket} onClick={toggle}>
            [
          </span>
          <div className={styles.jsonChildren}>
            {arr.map((item, idx) => (
              <div key={idx} className={styles.jsonLine}>
                <JSONNode value={item} depth={depth + 1} keyName={String(idx)} />
                {idx < arr.length - 1 && (
                  <span className={styles.jsonComma}>,</span>
                )}
              </div>
            ))}
          </div>
          <span className={styles.jsonBracket}>]</span>
        </span>
      );
    }

    if (type === "object") {
      const obj = value as { [key: string]: JSONValue };
      const keys = Object.keys(obj);
      if (keys.length === 0)
        return <span className={styles.jsonBracket}>{"{}"}</span>;
      if (collapsed)
        return (
          <span className={styles.jsonCollapsed} onClick={toggle}>
            {"{"}{" "}
            <span className={styles.jsonCount}>{keys.length} keys</span> {"}"}
          </span>
        );
      return (
        <span>
          <span className={styles.jsonBracket} onClick={toggle}>
            {"{"}
          </span>
          <div className={styles.jsonChildren}>
            {keys.map((k, idx) => (
              <div key={k} className={styles.jsonLine}>
                <span className={styles.jsonKey}>&quot;{k}&quot;</span>
                <span className={styles.jsonColon}>: </span>
                <JSONNode value={obj[k]} depth={depth + 1} keyName={k} />
                {idx < keys.length - 1 && (
                  <span className={styles.jsonComma}>,</span>
                )}
              </div>
            ))}
          </div>
          <span className={styles.jsonBracket}>{"}"}</span>
        </span>
      );
    }
  };

  return (
    <span>
      {keyName !== undefined && depth > 0 && (
        <>
          {isExpandable && (
            <button className={styles.toggleBtn} onClick={toggle}>
              {collapsed ? "▶" : "▼"}
            </button>
          )}
        </>
      )}
      {depth === 0 && isExpandable && (
        <button className={styles.toggleBtn} onClick={toggle}>
          {collapsed ? "▶" : "▼"}
        </button>
      )}
      {renderValue()}
    </span>
  );
}

// ─── Schema Extractor ─────────────────────────────────────────────────────────

function extractSchema(value: JSONValue, depth = 0): string {
  if (value === null) return "null";
  if (Array.isArray(value)) {
    if (value.length === 0) return "array<unknown>";
    return `array<${extractSchema(value[0], depth + 1)}>`;
  }
  if (typeof value === "object") {
    const keys = Object.keys(value);
    if (depth > 2) return "{ ... }";
    const inner = keys
      .map((k) => `"${k}": ${extractSchema((value as Record<string, JSONValue>)[k], depth + 1)}`)
      .join(", ");
    return `{ ${inner} }`;
  }
  return typeof value;
}

// ─── Entry Card ───────────────────────────────────────────────────────────────

function EntryCard({
  entry,
  index,
  isNew,
}: {
  entry: TriggerEntry;
  index: number;
  isNew: boolean;
}) {
  const [tab, setTab] = useState<"payload" | "schema" | "headers">("payload");
  const [copied, setCopied] = useState(false);

  const copyToClipboard = () => {
    navigator.clipboard.writeText(JSON.stringify(entry.payload, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const schema = extractSchema(entry.payload as JSONValue);
  const payloadType = getType(entry.payload as JSONValue);
  const badgeColor =
    payloadType === "object"
      ? styles.badgeObject
      : payloadType === "array"
      ? styles.badgeArray
      : payloadType === "string"
      ? styles.badgeString
      : payloadType === "number"
      ? styles.badgeNumber
      : styles.badgeOther;

  return (
    <div className={`${styles.card} ${isNew ? styles.cardNew : ""}`}>
      {/* Card Header */}
      <div className={styles.cardHeader}>
        <div className={styles.cardHeaderLeft}>
          <span className={styles.cardIndex}>#{index + 1}</span>
          <span className={`${styles.badge} ${badgeColor}`}>{payloadType}</span>
          <span className={styles.methodBadge}>POST</span>
        </div>
        <div className={styles.cardHeaderRight}>
          <span className={styles.cardSize}>{entry.size} bytes</span>
          <span className={styles.cardTime}>
            <span className={styles.cardDate}>{entry.date}</span>
            <span className={styles.cardTimeStr}>{entry.time}</span>
          </span>
        </div>
      </div>

      {/* ID Row */}
      <div className={styles.cardId}>
        <span className={styles.idLabel}>ID</span>
        <span className={styles.idValue}>{entry.id}</span>
      </div>

      {/* Tabs */}
      <div className={styles.tabs}>
        <button
          id={`tab-payload-${entry.id}`}
          className={`${styles.tab} ${tab === "payload" ? styles.tabActive : ""}`}
          onClick={() => setTab("payload")}
        >
          Payload
        </button>
        <button
          id={`tab-schema-${entry.id}`}
          className={`${styles.tab} ${tab === "schema" ? styles.tabActive : ""}`}
          onClick={() => setTab("schema")}
        >
          Schema
        </button>
        <button
          id={`tab-headers-${entry.id}`}
          className={`${styles.tab} ${tab === "headers" ? styles.tabActive : ""}`}
          onClick={() => setTab("headers")}
        >
          Headers
        </button>
        <button
          id={`copy-btn-${entry.id}`}
          className={styles.copyBtn}
          onClick={copyToClipboard}
        >
          {copied ? "✓ Copied" : "Copy JSON"}
        </button>
      </div>

      {/* Tab Content */}
      <div className={styles.tabContent}>
        {tab === "payload" && (
          <div className={styles.jsonTree}>
            <JSONNode value={entry.payload as JSONValue} depth={0} />
          </div>
        )}
        {tab === "schema" && (
          <div className={styles.schemaView}>
            <div className={styles.schemaLabel}>Inferred Type Structure</div>
            <pre className={styles.schemaPre}>{schema}</pre>
          </div>
        )}
        {tab === "headers" && (
          <div className={styles.headersView}>
            {Object.keys(entry.headers).length === 0 ? (
              <span className={styles.emptyMsg}>No headers captured</span>
            ) : (
              Object.entries(entry.headers).map(([k, v]) => (
                <div key={k} className={styles.headerRow}>
                  <span className={styles.headerKey}>{k}</span>
                  <span className={styles.headerVal}>{v}</span>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function Home() {
  const [entries, setEntries] = useState<TriggerEntry[]>([]);
  const [newIds, setNewIds] = useState<Set<string>>(new Set());
  const [liveMode, setLiveMode] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [totalCount, setTotalCount] = useState(0);
  const [clearing, setClearing] = useState(false);
  const prevIdsRef = useRef<Set<string>>(new Set());

  const fetchEntries = useCallback(async () => {
    try {
      const res = await fetch("/api/trigger");
      const data = await res.json();
      const fetched: TriggerEntry[] = data.entries ?? [];

      const freshIds = new Set<string>();
      fetched.forEach((e) => {
        if (!prevIdsRef.current.has(e.id)) {
          freshIds.add(e.id);
        }
      });

      if (freshIds.size > 0) {
        setNewIds(freshIds);
        setTimeout(
          () =>
            setNewIds((prev) => {
              const next = new Set(prev);
              freshIds.forEach((id) => next.delete(id));
              return next;
            }),
          2000
        );
      }

      prevIdsRef.current = new Set(fetched.map((e) => e.id));
      setEntries(fetched);
      setTotalCount(fetched.length);
      setLastUpdated(new Date());
    } catch {
      // silently fail
    }
  }, []);

  useEffect(() => {
    fetchEntries();
  }, [fetchEntries]);

  useEffect(() => {
    if (!liveMode) return;
    const interval = setInterval(fetchEntries, 2000);
    return () => clearInterval(interval);
  }, [liveMode, fetchEntries]);

  const handleClear = async () => {
    setClearing(true);
    await fetch("/api/trigger", { method: "DELETE" });
    setEntries([]);
    setTotalCount(0);
    prevIdsRef.current = new Set();
    setClearing(false);
  };

  const [endpointUrl, setEndpointUrl] = useState("/api/trigger");
  useEffect(() => {
    setEndpointUrl(`${window.location.origin}/api/trigger`);
  }, []);

  const [copiedUrl, setCopiedUrl] = useState(false);
  const copyUrl = () => {
    navigator.clipboard.writeText(endpointUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  return (
    <main className={styles.main}>
      {/* ─── Hero ─── */}
      <div className={styles.hero}>
        <div className={styles.heroGlow} />
        <div className={styles.heroContent}>
          <div className={styles.heroTagline}>
            <span className={styles.liveIndicator} />
            Real-time POST Payload Inspector
          </div>
          <h1 className={styles.heroTitle}>
            Trigger<span className={styles.heroAccent}>Inspector</span>
          </h1>
          <p className={styles.heroDesc}>
            Send any JSON payload to the endpoint below — it appears here
            instantly. Zero auth required.
          </p>

          {/* Endpoint Display */}
          <div className={styles.endpointBox}>
            <span className={styles.endpointMethod}>POST</span>
            <span className={styles.endpointUrl}>{endpointUrl}</span>
            <button
              id="copy-endpoint-btn"
              className={styles.endpointCopyBtn}
              onClick={copyUrl}
            >
              {copiedUrl ? "✓" : "Copy"}
            </button>
          </div>

          {/* Curl example */}
          <div className={styles.curlBox}>
            <span className={styles.curlLabel}>Quick test</span>
            <pre className={styles.curlPre}>{`curl -X POST ${endpointUrl} \\
  -H "Content-Type: application/json" \\
  -d '{"event": "test", "value": 42}'`}</pre>
          </div>
        </div>
      </div>

      {/* ─── Controls Bar ─── */}
      <div className={styles.controlsBar}>
        <div className={styles.controlsLeft}>
          <div className={styles.statPill}>
            <span className={styles.statNum}>{totalCount}</span>
            <span className={styles.statLabel}>
              {totalCount === 1 ? "payload" : "payloads"}
            </span>
          </div>
          {lastUpdated && (
            <span className={styles.lastUpdated}>
              Last polled {lastUpdated.toLocaleTimeString()}
            </span>
          )}
        </div>
        <div className={styles.controlsRight}>
          <button
            id="live-mode-btn"
            className={`${styles.controlBtn} ${liveMode ? styles.controlBtnActive : ""}`}
            onClick={() => setLiveMode((v) => !v)}
          >
            <span
              className={`${styles.dot} ${liveMode ? styles.dotLive : ""}`}
            />
            {liveMode ? "Live" : "Paused"}
          </button>
          <button
            id="refresh-btn"
            className={styles.controlBtn}
            onClick={fetchEntries}
          >
            ↺ Refresh
          </button>
          <button
            id="clear-btn"
            className={`${styles.controlBtn} ${styles.controlBtnDanger}`}
            onClick={handleClear}
            disabled={clearing || totalCount === 0}
          >
            {clearing ? "Clearing…" : "Clear All"}
          </button>
        </div>
      </div>

      {/* ─── Entries ─── */}
      <div className={styles.entries}>
        {entries.length === 0 ? (
          <div className={styles.emptyState}>
            <div className={styles.emptyIcon}>📡</div>
            <div className={styles.emptyTitle}>Waiting for payloads…</div>
            <div className={styles.emptyDesc}>
              Send a POST request to{" "}
              <code className={styles.emptyCode}>/api/trigger</code> and it will
              show up here instantly.
            </div>
          </div>
        ) : (
          entries.map((entry, idx) => (
            <EntryCard
              key={entry.id}
              entry={entry}
              index={idx}
              isNew={newIds.has(entry.id)}
            />
          ))
        )}
      </div>
    </main>
  );
}
