"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, Points, PointMaterial } from "@react-three/drei";
import { Grid3X3, Cpu, Activity, Settings2 } from "lucide-react";

type ScanStatus = "idle" | "running" | "completed" | "error";

interface GoScanPortClient {
  port: number;
  state: "open" | "closed" | "filtered";
  service?: string;
  version?: string;
  banner?: string;
}

interface GoScanHostClient {
  ip: string;
  hostname?: string;
  ports: GoScanPortClient[];
  os?: string;
  timestamp: string;
}

interface GoScanResultClient {
  id: string;
  target: string;
  startTime: string;
  endTime?: string;
  duration?: number;
  hosts: GoScanHostClient[];
  status: ScanStatus;
  progress: number;
  error?: string;
}

interface FormState {
  target: string;
  ports: string;
  threads: number;
  timeout: number;
  ping: boolean;
  serviceDetection: boolean;
  osDetection: boolean;
  verbose: boolean;
}

function usePrismCursor() {
  const [core, setCore] = useState({ x: 0, y: 0 });
  const [trail, setTrail] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const move = (e: MouseEvent) => {
      setCore({ x: e.clientX, y: e.clientY });
    };
    window.addEventListener("pointermove", move);
    return () => window.removeEventListener("pointermove", move);
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => {
      setTrail((prev) => ({
        x: prev.x + (core.x - prev.x) * 0.13,
        y: prev.y + (core.y - prev.y) * 0.13,
      }));
    }, 16);
    return () => window.clearInterval(id);
  }, [core.x, core.y]);

  return { core, trail };
}

function PrismLattice() {
  const nodes = useMemo(
    () =>
      new Float32Array(
        Array.from({ length: 2800 }).flatMap(() => {
          const r = 1.3 + Math.random() * 0.7;
          const theta = Math.random() * Math.PI * 2;
          const y = (Math.random() - 0.5) * 1.0;
          const x = r * Math.cos(theta);
          const z = r * Math.sin(theta);
          return [x, y, z];
        }),
      ),
    [],
  );

  return (
    <group>
      <Points positions={nodes} stride={3}>
        <PointMaterial
          transparent
          color="#38bdf8"
          size={0.012}
          sizeAttenuation
          depthWrite={false}
        />
      </Points>
    </group>
  );
}

async function runScan(form: FormState): Promise<GoScanResultClient> {
  const res = await fetch("/api/scan", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      target: form.target,
      ports: form.ports || undefined,
      threads: form.threads,
      timeout: form.timeout,
      ping: form.ping,
      serviceDetection: form.serviceDetection,
      osDetection: form.osDetection,
      verbose: form.verbose,
    }),
  });

  const json = await res.json();
  if (!json.ok) {
    throw new Error(json.error ?? "GoScan failed");
  }
  return json.result as GoScanResultClient;
}

export default function GoScanPrismPage() {
  const [form, setForm] = useState<FormState>({
    target: "192.168.1.0/24",
    ports: "1-1000",
    threads: 512,
    timeout: 2000,
    ping: true,
    serviceDetection: true,
    osDetection: false,
    verbose: false,
  });
  const [status, setStatus] = useState<ScanStatus>("idle");
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<GoScanResultClient | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { core, trail } = usePrismCursor();

  const openPortsCount = useMemo(
    () =>
      result?.hosts.reduce(
        (acc, host) =>
          acc + host.ports.filter((p) => p.state === "open").length,
        0,
      ) ?? 0,
    [result],
  );
  const hostCount = result?.hosts.length ?? 0;

  const handleChange = <K extends keyof FormState>(
    key: K,
    value: FormState[K],
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async () => {
    if (!form.target.trim()) return;
    setStatus("running");
    setProgress(8);
    setError(null);
    setResult(null);

    try {
      const r = await runScan(form);
      setResult({
        ...r,
        startTime: String(r.startTime),
        endTime: r.endTime ? String(r.endTime) : undefined,
        hosts: r.hosts.map((h) => ({
          ...h,
          timestamp: String(h.timestamp),
        })),
      });
      setProgress(r.progress ?? 100);
      setStatus(r.status);
    } catch (err: any) {
      setError(err.message ?? "Scan failed");
      setStatus("error");
      setProgress(0);
    }
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-[radial-gradient(circle_at_top,_#020617,_#020617_55%)] text-slate-50">
      <div className="pointer-events-none fixed inset-[-20%] opacity-85">
        <div className="prism-orbit absolute inset-[14%] animate-prism-orbit" />
        <div className="prism-orbit-inner absolute inset-[24%] animate-prism-glow" />
      </div>
      <div className="prism-noise" />

      <div className="pointer-events-none absolute inset-0 opacity-90">
        <Canvas
          camera={{ position: [0, 0, 3.1], fov: 55 }}
          className="h-full w-full"
        >
          <color attach="background" args={["#020617"]} />
          <ambientLight intensity={0.25} />
          <pointLight
            position={[4, 8, 10]}
            intensity={1.4}
            color="#38bdf8"
          />
          <PrismLattice />
          <OrbitControls
            enableZoom={false}
            enablePan={false}
            autoRotate
            autoRotateSpeed={0.45}
          />
        </Canvas>
      </div>

      <div className="relative z-10 flex min-h-screen flex-col px-4 py-6 sm:px-6 lg:px-12">
        <header className="mb-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="rounded-2xl bg-slate-900/80 p-[2px] shadow-prism-soft backdrop-blur-xl">
              <div className="flex items-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400/85 via-sky-400/85 to-violet-500/85 px-4 py-1.5 text-[0.7rem] font-semibold tracking-[0.32em] text-slate-950">
                <Grid3X3 className="h-4 w-4" />
                <span>PLAY NEXUS · GOSCAN PRISM</span>
              </div>
            </div>
            <div className="hidden flex-col sm:flex">
              <span className="prism-holo-text text-[0.7rem]">
                HOST & PORT GLASS LATTICE
              </span>
              <span className="mt-1 text-xs text-cyan-100/85">
                Each open port becomes a facet in a living prism of your
                network.
              </span>
            </div>
          </div>
          <div className="flex items-center gap-3 text-xs text-cyan-100/80">
            <div className="hidden items-center gap-2 rounded-full bg-slate-900/75 px-3 py-1 backdrop-blur-xl sm:flex">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.9)]" />
              <span className="text-[0.65rem] uppercase tracking-[0.26em]">
                LATTICE ONLINE
              </span>
            </div>
            <div className="flex items-center gap-1 rounded-full bg-sky-500/20 px-3 py-1 text-[0.65rem] uppercase tracking-[0.26em] text-sky-100">
              <Cpu className="h-3 w-3" />
              <span>GOSCAN CORE</span>
            </div>
          </div>
        </header>

        <div className="relative flex flex-1 flex-col gap-5 lg:flex-row">
          {/* Left configuration prism slab */}
          <section className="prism-glass relative flex w-full flex-col gap-5 overflow-hidden rounded-3xl border-cyan-200/35 bg-slate-900/60 p-4 shadow-prism-soft backdrop-blur-3xl sm:p-6 lg:w-[40%]">
            <div className="prism-grid" />
            <div className="prism-glare" />

            <div className="relative flex items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="prism-badge">
                  <span className="prism-badge-node" />
                  <span>GoScan Sweep</span>
                </div>
                <h1 className="text-xl font-semibold tracking-tight text-cyan-100 sm:text-2xl">
                  Define your segment
                </h1>
                <p className="max-w-md text-xs text-sky-100/80">
                  Set the CIDR, port band, and thread count. GoScan will flood
                  the lattice and surface responsive nodes.
                </p>
              </div>
            </div>

            <div className="relative mt-2 space-y-3 text-xs">
              <div>
                <label className="mb-1 flex items-center justify-between text-[0.7rem] uppercase tracking-[0.28em] text-cyan-100/85">
                  <span>Target</span>
                  <span className="text-[0.65rem] text-cyan-200/75">
                    e.g. 10.0.0.0/24
                  </span>
                </label>
                <input
                  className="w-full rounded-xl border border-cyan-200/45 bg-slate-900/85 px-3 py-2 text-xs text-slate-50 shadow-prism-soft outline-none backdrop-blur-xl placeholder:text-slate-400 focus:border-cyan-200/80"
                  value={form.target}
                  onChange={(e) => handleChange("target", e.target.value)}
                  placeholder="192.168.1.0/24"
                  disabled={status === "running"}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[0.7rem] uppercase tracking-[0.28em] text-cyan-100/85">
                    Ports
                  </label>
                  <input
                    className="w-full rounded-xl border border-cyan-200/45 bg-slate-900/85 px-3 py-2 text-xs text-slate-50 shadow-prism-soft outline-none backdrop-blur-xl placeholder:text-slate-400 focus:border-cyan-200/80"
                    value={form.ports}
                    onChange={(e) => handleChange("ports", e.target.value)}
                    placeholder="1-1000 or 22,80,443"
                    disabled={status === "running"}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-[0.7rem] uppercase tracking-[0.28em] text-cyan-100/85">
                      Threads
                    </label>
                    <input
                      type="number"
                      className="w-full rounded-xl border border-cyan-200/45 bg-slate-900/85 px-2 py-2 text-xs text-slate-50 shadow-prism-soft outline-none backdrop-blur-xl"
                      value={form.threads}
                      min={1}
                      max={4096}
                      onChange={(e) =>
                        handleChange("threads", Number(e.target.value) || 1)
                      }
                      disabled={status === "running"}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[0.7rem] uppercase tracking-[0.28em] text-cyan-100/85">
                      Timeout
                    </label>
                    <input
                      type="number"
                      className="w-full rounded-xl border border-cyan-200/45 bg-slate-900/85 px-2 py-2 text-xs text-slate-50 shadow-prism-soft outline-none backdrop-blur-xl"
                      value={form.timeout}
                      min={100}
                      max={60000}
                      onChange={(e) =>
                        handleChange(
                          "timeout",
                          Number(e.target.value) || 1000,
                        )
                      }
                      disabled={status === "running"}
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[0.7rem] text-cyan-100/85">
                {[
                  ["ping", "Ping", form.ping],
                  ["serviceDetection", "Services", form.serviceDetection],
                  ["osDetection", "OS detect", form.osDetection],
                  ["verbose", "Verbose", form.verbose],
                ].map(([key, label, enabled]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() =>
                      handleChange(
                        key as keyof FormState,
                        !form[key as keyof FormState] as any,
                      )
                    }
                    className={`flex items-center justify-between rounded-2xl border px-2.5 py-1.5 backdrop-blur-xl transition ${
                      enabled
                        ? "border-cyan-200/70 bg-cyan-500/15 text-cyan-100 shadow-prism-soft"
                        : "border-slate-600/70 bg-slate-900/75 text-slate-200"
                    }`}
                    disabled={status === "running"}
                  >
                    <span className="text-[0.7rem] uppercase tracking-[0.26em]">
                      {label}
                    </span>
                    <span
                      className={`h-1.5 w-6 rounded-full ${
                        enabled
                          ? "bg-gradient-to-r from-emerald-400 to-sky-400"
                          : "bg-slate-600/80"
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-2 flex items-center justify-between gap-3">
              <div className="flex flex-col gap-1 text-[0.7rem] text-cyan-100/85">
                <span className="uppercase tracking-[0.28em]">
                  Status:{" "}
                  <span className="text-emerald-300">
                    {status === "idle"
                      ? "Awaiting sweep"
                      : status === "running"
                        ? "Scanning lattice"
                        : status === "completed"
                          ? "Topology locked"
                          : "Disruption"}
                  </span>
                </span>
                <span className="text-[0.65rem] text-cyan-200/85">
                  Hosts: {hostCount} · Open ports: {openPortsCount}
                </span>
              </div>

              <button
                type="button"
                onClick={handleSubmit}
                disabled={status === "running" || !form.target.trim()}
                className="group inline-flex items-center gap-2 rounded-2xl border border-cyan-200/75 bg-gradient-to-br from-cyan-400/95 via-sky-400/95 to-violet-500/95 px-5 py-2 text-xs font-semibold uppercase tracking-[0.32em] text-slate-950 shadow-[0_0_32px_rgba(56,189,248,0.95)] transition hover:scale-[1.03] hover:shadow-[0_0_40px_rgba(56,189,248,1)] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Settings2 className="h-3.5 w-3.5" />
                <span>
                  {status === "running" ? "Scanning…" : "Forge prism"}
                </span>
              </button>
            </div>
          </section>

          {/* Right lattice visualization */}
          <section className="relative flex-1 space-y-4 overflow-hidden rounded-3xl border border-cyan-200/35 bg-slate-950/75 p-4 shadow-prism-soft backdrop-blur-3xl sm:p-6">
            <div className="prism-scanband animate-prism-scan" />

            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="prism-holo-text text-[0.7rem]">
                  HOST & PORT LATTICE
                </p>
                <p className="mt-1 text-xs text-sky-100/85">
                  Each node is a host; bright facets represent open ports and
                  detected services.
                </p>
              </div>
              <div className="flex items-center gap-2 text-[0.7rem] text-cyan-100/85">
                <span className="rounded-full bg-emerald-500/20 px-3 py-1 text-emerald-200">
                  {hostCount} hosts
                </span>
                <span className="rounded-full bg-sky-500/25 px-3 py-1 text-sky-100">
                  {openPortsCount} open ports
                </span>
              </div>
            </div>

            <div className="relative mt-1">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800/80">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-sky-400 to-violet-500 shadow-[0_0_20px_rgba(56,189,248,0.9)]"
                  initial={{ width: "0%" }}
                  animate={{
                    width:
                      status === "running"
                        ? `${Math.max(progress, 10)}%`
                        : status === "completed"
                          ? "100%"
                          : `${progress}%`,
                  }}
                  transition={{ duration: 0.45, ease: "easeOut" }}
                />
              </div>
              <div className="mt-1 flex items-center justify-between text-[0.65rem] text-slate-300/85">
                <span>
                  Progress:{" "}
                  <span className="text-cyan-200">
                    {Math.round(progress)}%
                  </span>
                </span>
                <span>
                  {result?.duration
                    ? `${(result.duration / 1000).toFixed(2)}s`
                    : status === "running"
                      ? "Casting probes…"
                      : ""}
                </span>
              </div>
            </div>

            <div className="relative mt-3 grid max-h-[60vh] grid-cols-1 gap-4 overflow-hidden lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
              <div className="relative overflow-hidden rounded-2xl border border-cyan-200/35 bg-slate-900/80 p-3 text-xs backdrop-blur-2xl">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[0.7rem] uppercase tracking-[0.28em] text-cyan-100/85">
                    Host surfaces
                  </span>
                  <span className="rounded-full bg-slate-800/90 px-2 py-1 text-[0.65rem] text-slate-200">
                    Sorted by activity
                  </span>
                </div>

                <div className="mt-2 h-[260px] overflow-auto pr-1">
                  <AnimatePresence initial={false}>
                    {(result?.hosts ?? []).length ? (
                      result!.hosts.map((host) => {
                        const open = host.ports.filter(
                          (p) => p.state === "open",
                        );
                        return (
                          <motion.div
                            key={host.ip}
                            layout
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -8 }}
                            transition={{ duration: 0.25 }}
                            className="mb-2 rounded-2xl border border-slate-700/70 bg-slate-950/85 p-2.5 text-[0.7rem] text-slate-100 shadow-sm"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex flex-col">
                                <span className="font-mono text-[0.7rem] text-cyan-100">
                                  {host.ip}
                                </span>
                                <span className="text-[0.65rem] text-slate-400">
                                  {host.hostname ?? "—"}
                                </span>
                              </div>
                              <div className="flex flex-col items-end gap-0.5 text-[0.65rem]">
                                <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-emerald-200">
                                  {open.length} open
                                </span>
                                <span className="text-slate-400">
                                  {host.os ?? "Unknown OS"}
                                </span>
                              </div>
                            </div>
                            {!!open.length && (
                              <div className="mt-2 flex flex-wrap gap-1.5">
                                {open.map((p) => (
                                  <span
                                    key={`${host.ip}-${p.port}`}
                                    className="rounded-full bg-sky-500/15 px-2 py-0.5 text-[0.65rem] text-sky-100"
                                  >
                                    {p.port}
                                    {p.service && ` · ${p.service}`}
                                    {p.version && ` · ${p.version}`}
                                  </span>
                                ))}
                              </div>
                            )}
                          </motion.div>
                        );
                      })
                    ) : (
                      <div className="flex h-full items-center justify-center text-[0.7rem] text-slate-400">
                        No lattice yet. Run a GoScan sweep to populate host
                        nodes.
                      </div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              <div className="flex flex-col gap-3 text-[0.7rem]">
                <div className="relative flex-1 rounded-2xl border border-indigo-400/50 bg-slate-900/80 p-3 backdrop-blur-2xl">
                  <p className="text-[0.7rem] uppercase tracking-[0.28em] text-indigo-100/85">
                    Segment summary
                  </p>
                  <div className="mt-2 space-y-1.5 text-slate-200">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Target</span>
                      <span className="text-cyan-100">
                        {result?.target ?? form.target}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Hosts</span>
                      <span className="text-emerald-200">
                        {result?.hosts.length ?? 0}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Open ports</span>
                      <span className="text-sky-200">{openPortsCount}</span>
                    </div>
                  </div>
                  <div className="mt-3 rounded-xl border border-slate-700/70 bg-slate-950/90 p-2 text-[0.65rem] text-slate-300">
                    <p className="mb-1 text-[0.65rem] uppercase tracking-[0.28em] text-slate-400">
                      Parameters
                    </p>
                    <ul className="space-y-1">
                      <li>
                        <span className="text-slate-400">Threads</span>{" "}
                        <span className="text-slate-100">{form.threads}</span>
                      </li>
                      <li>
                        <span className="text-slate-400">Timeout</span>{" "}
                        <span className="text-slate-100">
                          {form.timeout} ms
                        </span>
                      </li>
                      <li>
                        <span className="text-slate-400">Ping</span>{" "}
                        <span className="text-slate-100">
                          {form.ping ? "Enabled" : "Disabled"}
                        </span>
                      </li>
                      <li>
                        <span className="text-slate-400">Service detection</span>{" "}
                        <span className="text-slate-100">
                          {form.serviceDetection ? "Enabled" : "Disabled"}
                        </span>
                      </li>
                      <li>
                        <span className="text-slate-400">OS detection</span>{" "}
                        <span className="text-slate-100">
                          {form.osDetection ? "Enabled" : "Disabled"}
                        </span>
                      </li>
                    </ul>
                  </div>
                </div>

                <div className="relative rounded-2xl border border-rose-400/55 bg-slate-900/80 p-3 text-[0.65rem] text-rose-100 backdrop-blur-2xl">
                  <p className="mb-1 text-[0.7rem] uppercase tracking-[0.28em] text-rose-100/85">
                    Telemetry & anomalies
                  </p>
                  <div className="max-h-24 overflow-auto pr-1 text-rose-200">
                    {error ? (
                      <p>{error}</p>
                    ) : (
                      <p className="text-rose-100/80">
                        No anomalies surfaced. GoScan prism is harmonized with
                        your current segment.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

      <div className="prism-cursor">
        <div
          className="prism-cursor-trail"
          style={{
            transform: `translate3d(${trail.x - 75}px, ${trail.y - 75}px, 0)`,
          }}
        />
        <div
          className="prism-cursor-core"
          style={{
            transform: `translate3d(${core.x - 16}px, ${core.y - 16}px, 0)`,
          }}
        />
      </div>
    </main>
  );
}


