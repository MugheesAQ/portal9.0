import React, { useState, useEffect, useRef } from "react";
import { Terminal, ShieldAlert, Zap, RefreshCw, Layers, CheckCircle2, TrendingUp, AlertTriangle } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface Pod {
  id: string;
  name: string;
  ip: string;
  status: "UP" | "DOWN" | "RECOVERING";
  restarts: number;
}

interface LogEntry {
  time: string;
  source: string;
  type: "info" | "warn" | "error" | "success";
  text: string;
}

export default function ChaosDemoPanel() {
  const [pods, setPods] = useState<Pod[]>([
    { id: "nginx", name: "nginx-api-gateway", ip: "10.0.1.5", status: "UP", restarts: 0 },
    { id: "auth", name: "auth-service-pod-1", ip: "10.0.2.14", status: "UP", restarts: 0 },
    { id: "citizen-1", name: "citizen-services-replica-1", ip: "10.0.4.12", status: "UP", restarts: 0 },
    { id: "citizen-2", name: "citizen-services-replica-2", ip: "10.0.4.13", status: "UP", restarts: 0 },
    { id: "monitoring", name: "prometheus-grafana", ip: "10.0.5.100", status: "UP", restarts: 0 },
  ]);

  const [logs, setLogs] = useState<LogEntry[]>([
    { time: "19:27:01", source: "NGINX", type: "info", text: "Gateway initialised on port 80. Proxying /citizen and /officer." },
    { time: "19:27:03", source: "PROM", type: "success", text: "Scrape successful: auth-service, citizen-services (2/2 nodes UP)." },
    { time: "19:27:05", source: "SYS", type: "info", text: "All 5 nodes running healthy in namespace desc-portal-mardan." }
  ]);

  const [isChaosRunning, setIsChaosRunning] = useState(false);
  const [chaosProgress, setChaosProgress] = useState(0); // 0: healthy, 1: crashed, 2: recovering
  
  // Realtime simulated metric states
  const [reqRate, setReqRate] = useState<number[]>(Array(15).fill(42));
  const [latency, setLatency] = useState<number[]>(Array(15).fill(12));
  const [errorRate, setErrorRate] = useState<number[]>(Array(15).fill(0));

  const logEndRef = useRef<HTMLDivElement>(null);

  // Helper to add logs
  const addLog = (source: string, type: "info" | "warn" | "error" | "success", text: string) => {
    const time = new Date().toLocaleTimeString();
    setLogs(prev => [...prev.slice(-30), { time, source, type, text }]);
  };

  // Metric ticker simulation
  useEffect(() => {
    const interval = setInterval(() => {
      setReqRate(prev => {
        const next = [...prev.slice(1)];
        // Normal baseline is 38-45
        let val = 40 + Math.floor(Math.random() * 8);
        if (isChaosRunning && chaosProgress === 1) {
          // Chaos spike/fluctuation
          val = 22 + Math.floor(Math.random() * 10);
        }
        next.push(val);
        return next;
      });

      setLatency(prev => {
        const next = [...prev.slice(1)];
        let val = 10 + Math.floor(Math.random() * 5); // Normal is 10-15ms
        if (isChaosRunning) {
          if (chaosProgress === 1) {
            val = 290 + Math.floor(Math.random() * 60); // Spike to 290-350ms
          } else if (chaosProgress === 2) {
            val = 80 + Math.floor(Math.random() * 25); // Mid recovery 80-105ms
          }
        }
        next.push(val);
        return next;
      });

      setErrorRate(prev => {
        const next = [...prev.slice(1)];
        let val = 0; // Healthy error is 0%
        if (isChaosRunning) {
          if (chaosProgress === 1) {
            val = 35 + Math.floor(Math.random() * 15); // 35%-50% error spike
          } else if (chaosProgress === 2) {
            val = 5 + Math.floor(Math.random() * 8); // 5%-13% errors
          }
        }
        next.push(val);
        return next;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isChaosRunning, chaosProgress]);

  // Scroll logs to bottom
  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [logs]);

  // Chaos simulation state engine
  const triggerChaos = () => {
    if (isChaosRunning) return;

    setIsChaosRunning(true);
    setChaosProgress(1); // Down

    // 1. Crash the replica
    setPods(prev => prev.map(p => {
      if (p.id === "citizen-1") {
        return { ...p, status: "DOWN", restarts: p.restarts + 1 };
      }
      return p;
    }));

    addLog("CHAOS", "error", "Simulating direct Docker kill signal: citizen-services-replica-1 terminated.");
    addLog("NGINX", "warn", "Upstream server 10.0.4.12:4002 connection refused. Failing over to 10.0.4.13:4002.");
    addLog("PROM", "error", "Alert raised: 'CitizenServicesReplicaDown' (1/2 replicas available).");
    addLog("NGINX", "error", "High gateway error rate detected. Latency spiking due to backend retry exhaustion.");

    // Stage 2: Move to recovering in 3.5 seconds
    setTimeout(() => {
      setChaosProgress(2); // Recovering
      setPods(prev => prev.map(p => {
        if (p.id === "citizen-1") {
          return { ...p, status: "RECOVERING" };
        }
        return p;
      }));

      addLog("KUBE", "warn", "ReplicaSet manager detected cluster drift. Creating new container instance.");
      addLog("SYS", "info", "Starting citizen-services process in container citizen-services-replica-1...");
      addLog("SYS", "info", "Loading configuration parameters, initializing in-memory state engine...");
      addLog("PROM", "info", "Upstream node 10.0.4.12 responding to ping. Waiting for TCP readiness probe.");
    }, 4000);

    // Stage 3: Full recovery in 8.5 seconds
    setTimeout(() => {
      setChaosProgress(0); // Restored
      setIsChaosRunning(false);
      setPods(prev => prev.map(p => {
        if (p.id === "citizen-1") {
          return { ...p, status: "UP" };
        }
        return p;
      }));

      addLog("SYS", "success", "Readiness probe passed on http://10.0.4.12:4002/api/health.");
      addLog("NGINX", "success", "Re-enabled 10.0.4.12:4002 in NGINX upstream failover pool.");
      addLog("PROM", "success", "All alerts cleared. Cluster returns to pristine operational state.");
    }, 8500);
  };

  // Render tiny SVG sparkline
  const renderSparkline = (data: number[], color: string, maxVal: number) => {
    const width = 140;
    const height = 40;
    const padding = 2;
    const points = data.map((val, index) => {
      const x = (index / (data.length - 1)) * (width - padding * 2) + padding;
      const y = height - (Math.min(val / maxVal, 1) * (height - padding * 2)) - padding;
      return `${x},${y}`;
    }).join(" ");

    return (
      <svg width="100%" height={height} className="overflow-visible">
        <polyline
          fill="none"
          stroke={color}
          strokeWidth="2.5"
          points={points}
        />
        {/* Glowing dot on last point */}
        {data.length > 0 && (
          <circle
            cx={(data.length - 1) / (data.length - 1) * (width - padding * 2) + padding}
            cy={height - (Math.min(data[data.length - 1] / maxVal, 1) * (height - padding * 2)) - padding}
            r="3.5"
            fill={color}
            className="animate-ping"
          />
        )}
      </svg>
    );
  };

  return (
    <div id="chaos-monitoring-panel" className="bg-slate-900 text-slate-100 rounded-xl p-6 border border-slate-800 shadow-2xl">
      <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-slate-800 pb-4 mb-5 gap-3">
        <div>
          <h3 className="text-lg font-bold font-mono tracking-wide text-cyan-400 flex items-center gap-2">
            <Layers className="h-5 w-5 animate-pulse" /> DESC-MARDAN MULTI-NODE GATEWAY CONTROLLER (2027)
          </h3>
          <p className="text-xs text-slate-400 font-sans mt-0.5">
            Real-time NGINX load balancing, upstream failovers, and ReplicaSet self-healing simulations.
          </p>
        </div>

        <button
          onClick={triggerChaos}
          disabled={isChaosRunning}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-mono font-bold uppercase transition-all shadow-md ${
            isChaosRunning
              ? "bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700"
              : "bg-red-500 hover:bg-red-600 text-white border border-red-400 animate-pulse hover:shadow-red-500/20"
          }`}
        >
          <Zap className={`h-4 w-4 ${isChaosRunning ? "animate-spin" : ""}`} />
          {isChaosRunning ? `Chaos Active (${chaosProgress === 1 ? "SPIKE" : "HEALING"})` : "Simulate Pod Kill"}
        </button>
      </div>

      {/* Main Grid: Pod State & Sparklines */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
        
        {/* Kubernetes Cluster Container Grid */}
        <div className="lg:col-span-7 space-y-4">
          <h4 className="text-xs font-mono font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-cyan-400 animate-ping"></span> Live Service Replicas
          </h4>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {pods.map(pod => {
              const statusColors = {
                UP: "border-emerald-500/30 bg-emerald-950/25 text-emerald-300",
                DOWN: "border-red-500/40 bg-red-950/40 text-red-300 animate-pulse",
                RECOVERING: "border-amber-500/30 bg-amber-950/35 text-amber-300 animate-pulse"
              };

              const indicatorColors = {
                UP: "bg-emerald-400",
                DOWN: "bg-red-500",
                RECOVERING: "bg-amber-400"
              };

              return (
                <div
                  key={pod.id}
                  className={`p-3.5 rounded-lg border flex flex-col justify-between transition-all duration-500 ${statusColors[pod.status]}`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="font-mono text-xs font-semibold">{pod.name}</div>
                      <div className="text-[10px] text-slate-400 font-mono mt-0.5">{pod.ip}</div>
                    </div>
                    <span className="flex h-2.5 w-2.5 relative">
                      {pod.status !== "UP" && (
                        <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${indicatorColors[pod.status]}`}></span>
                      )}
                      <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${indicatorColors[pod.status]}`}></span>
                    </span>
                  </div>

                  <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-800/50 text-[10px]">
                    <span className="font-mono uppercase text-slate-400">Status: {pod.status}</span>
                    <span className="font-mono bg-slate-900/60 text-slate-300 px-1.5 py-0.5 rounded border border-slate-800">
                      Restarts: {pod.restarts}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Real-time Simulated Grafana Metrics */}
        <div className="lg:col-span-5 bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-4">
          <h4 className="text-xs font-mono font-semibold uppercase tracking-wider text-slate-400 flex items-center justify-between">
            <span>GRAFANA TELEMETRY SENSORS</span>
            <span className="text-[10px] bg-slate-900 text-cyan-400 px-1.5 py-0.5 rounded font-mono border border-slate-800">
              Scrape Interval: 1s
            </span>
          </h4>

          {/* Metric 1 */}
          <div className="bg-slate-900/50 p-2.5 rounded border border-slate-800 flex items-center justify-between gap-4">
            <div className="min-w-[80px]">
              <div className="text-[10px] text-slate-400 font-mono">Gateway Load</div>
              <div className="text-lg font-mono font-bold text-slate-100 mt-0.5">
                {reqRate[reqRate.length - 1]} <span className="text-[10px] text-slate-400 font-normal">req/s</span>
              </div>
            </div>
            <div className="flex-1 max-w-[150px]">
              {renderSparkline(reqRate, "#38bdf8", 60)}
            </div>
          </div>

          {/* Metric 2 */}
          <div className={`p-2.5 rounded border flex items-center justify-between gap-4 transition-all duration-300 ${
            errorRate[errorRate.length - 1] > 20
              ? "bg-red-950/20 border-red-500/30 text-red-100"
              : "bg-slate-900/50 border-slate-800 text-slate-100"
          }`}>
            <div className="min-w-[80px]">
              <div className="text-[10px] text-slate-400 font-mono">HTTP 5xx Failures</div>
              <div className="text-lg font-mono font-bold mt-0.5 flex items-center gap-1">
                {errorRate[errorRate.length - 1]}%
                {errorRate[errorRate.length - 1] > 20 && (
                  <AlertTriangle className="h-4 w-4 text-red-400 animate-bounce" />
                )}
              </div>
            </div>
            <div className="flex-1 max-w-[150px]">
              {renderSparkline(errorRate, "#ef4444", 100)}
            </div>
          </div>

          {/* Metric 3 */}
          <div className="bg-slate-900/50 p-2.5 rounded border border-slate-800 flex items-center justify-between gap-4">
            <div className="min-w-[80px]">
              <div className="text-[10px] text-slate-400 font-mono">p95 Latency</div>
              <div className="text-lg font-mono font-bold text-slate-100 mt-0.5">
                {latency[latency.length - 1]} <span className="text-[10px] text-slate-400 font-normal">ms</span>
              </div>
            </div>
            <div className="flex-1 max-w-[150px]">
              {renderSparkline(latency, "#f59e0b", 400)}
            </div>
          </div>
        </div>

      </div>

      {/* Terminal logs section */}
      <div className="bg-slate-950 rounded-lg border border-slate-800 p-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-3">
          <div className="flex items-center gap-2 text-xs font-mono font-semibold text-slate-400">
            <Terminal className="h-4 w-4 text-cyan-400" /> CLUSTER CONSOLE STDOUT LOGSTREAM
          </div>
          <span className="text-[10px] font-mono text-slate-500">Live Scrape</span>
        </div>

        <div className="h-32 overflow-y-auto font-mono text-[11px] leading-relaxed space-y-1 pr-2">
          {logs.map((log, idx) => {
            const colors = {
              info: "text-blue-400",
              warn: "text-amber-400",
              error: "text-red-400 font-semibold",
              success: "text-emerald-400"
            };

            return (
              <div key={idx} className="flex items-start gap-2 hover:bg-slate-900/40 px-1 py-0.5 rounded transition-colors">
                <span className="text-slate-600 shrink-0">{log.time}</span>
                <span className="text-cyan-500 uppercase font-bold shrink-0">[{log.source}]</span>
                <span className={colors[log.type]}>{log.text}</span>
              </div>
            );
          })}
          <div ref={logEndRef} />
        </div>
      </div>
    </div>
  );
}
