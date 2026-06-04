import { useState, useEffect } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { formatDistanceToNow, shortAddr } from "./utils";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ABI = [
  { name: "submit", type: "function", stateMutability: "nonpayable", inputs: [{ name: "subject", type: "address" }, { name: "title", type: "string" }, { name: "finding", type: "string" }, { name: "recommendation", type: "string" }, { name: "severity", type: "uint8" }], outputs: [{ name: "", type: "uint256" }] },
  { name: "vote", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }, { name: "upvote", type: "bool" }], outputs: [] },
  { name: "getAudit", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ name: "auditor", type: "address" }, { name: "subject", type: "address" }, { name: "title", type: "string" }, { name: "finding", type: "string" }, { name: "recommendation", type: "string" }, { name: "severity", type: "uint8" }, { name: "upvotes", type: "uint256" }, { name: "downvotes", type: "uint256" }, { name: "timestamp", type: "uint256" }, { name: "myVote", type: "int8" }] },
  { name: "getAuditsBySubject", type: "function", stateMutability: "view", inputs: [{ name: "subject", type: "address" }], outputs: [{ name: "", type: "uint256[]" }] },
  { name: "getMyAuditIds", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256[]" }] },
  { name: "getReputationScore", type: "function", stateMutability: "view", inputs: [{ name: "subject", type: "address" }], outputs: [{ name: "total_", type: "uint256" }, { name: "upvotes_", type: "uint256" }, { name: "downvotes_", type: "uint256" }, { name: "criticals", type: "uint256" }] },
  { name: "totalAudits", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
] as const;

const ACCENT = "#f43f5e";
const SEVERITIES = [
  { label: "Info", color: "#38bdf8", bg: "#38bdf822" },
  { label: "Low", color: "#4ade80", bg: "#4ade8022" },
  { label: "Medium", color: "#fbbf24", bg: "#fbbf2422" },
  { label: "High", color: "#f97316", bg: "#f9731622" },
  { label: "Critical", color: "#ef4444", bg: "#ef444422" },
];

function AuditCard({ id, onRefetch, address }: { id: number; onRefetch: () => void; address?: string }) {
  const { data: audit, refetch } = useReadContract({ address: ADDR, abi: ABI, functionName: "getAudit", args: [BigInt(id)] });
  const { writeContract, isPending } = useWriteContract();
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();
  const { isSuccess } = useWaitForTransactionReceipt({ hash: txHash });
  useEffect(() => { if (isSuccess) { refetch(); onRefetch(); } }, [isSuccess]);
  if (!audit) return <div style={{ background: "#1e293b", borderRadius: 10, padding: 14, marginBottom: 8, color: "#475569", fontSize: 13 }}>Loading...</div>;
  const [auditor, subject, title, finding, recommendation, severity, upvotes, downvotes, timestamp, myVote] = audit as any;
  const sev = SEVERITIES[severity] ?? SEVERITIES[0];
  const isOwn = address && auditor.toLowerCase() === address.toLowerCase();
  return (
    <div style={{ background: "#1e293b", borderRadius: 10, padding: "14px 16px", marginBottom: 10, borderLeft: `3px solid ${sev.color}` }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 8, background: sev.bg, color: sev.color, fontWeight: 700 }}>{sev.label}</span>
          <span style={{ fontSize: 13, fontWeight: 600, color: "#e2e8f0" }}>{title}</span>
        </div>
        <span style={{ fontSize: 11, color: "#475569" }}>#{id}</span>
      </div>
      <div style={{ fontSize: 12, color: "#64748b", marginBottom: 6 }}>Subject: <span style={{ color: ACCENT }}>{shortAddr(subject)}</span> • By: {shortAddr(auditor)}</div>
      <div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 6 }}><span style={{ color: "#e2e8f0", fontWeight: 600 }}>Finding: </span>{finding}</div>
      {recommendation && <div style={{ fontSize: 12, color: "#64748b", marginBottom: 8 }}><span style={{ color: "#e2e8f0" }}>Fix: </span>{recommendation}</div>}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          {!isOwn && address && (
            <>
              <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "vote", args: [BigInt(id), true] }, { onSuccess: h => setTxHash(h) })} disabled={isPending} style={{ padding: "4px 10px", background: myVote === 1 ? "#4ade80" : "#334155", color: myVote === 1 ? "#000" : "#94a3b8", border: "none", borderRadius: 6, cursor: "pointer", fontSize: 12, fontWeight: 600 }}>
                👍 {upvotes.toString()}
              </button>
              <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "vote", args: [BigInt(id), false] }, { onSuccess: h => setTxHash(h) })} disabled={isPending} style={{ padding: "4px 10px", background: myVote === -1 ? "#ef4444" : "#334155", color: myVote === -1 ? "#fff" : "#94a3b8", border: "none", borderRadius: 6, cursor: "pointer", fontSize: 12, fontWeight: 600 }}>
                👎 {downvotes.toString()}
              </button>
            </>
          )}
          {(isOwn || !address) && (
            <span style={{ fontSize: 12, color: "#64748b" }}>👍 {upvotes.toString()} 👎 {downvotes.toString()}</span>
          )}
        </div>
        <span style={{ fontSize: 11, color: "#475569" }}>{formatDistanceToNow(Number(timestamp))}</span>
      </div>
    </div>
  );
}

export default function App() {
  const { address } = useAccount();
  const [tab, setTab] = useState<"browse" | "submit" | "profile">("browse");
  const [subject, setSubject] = useState("");
  const [titleStr, setTitleStr] = useState("");
  const [finding, setFinding] = useState("");
  const [recommendation, setRecommendation] = useState("");
  const [severity, setSeverity] = useState(0);
  const [lookupAddr, setLookupAddr] = useState("");
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();

  const { writeContract, isPending } = useWriteContract();
  const { isSuccess } = useWaitForTransactionReceipt({ hash: txHash });
  const { data: totalData, refetch } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalAudits" });
  const { data: myIds, refetch: refetchMy } = useReadContract({ address: ADDR, abi: ABI, functionName: "getMyAuditIds", query: { enabled: !!address } });
  const { data: subjectIds } = useReadContract({ address: ADDR, abi: ABI, functionName: "getAuditsBySubject", args: lookupAddr.length === 42 ? [lookupAddr as `0x${string}`] : undefined, query: { enabled: lookupAddr.length === 42 } });
  const { data: repScore } = useReadContract({ address: ADDR, abi: ABI, functionName: "getReputationScore", args: lookupAddr.length === 42 ? [lookupAddr as `0x${string}`] : undefined, query: { enabled: lookupAddr.length === 42 } });

  useEffect(() => { if (isSuccess) { refetch(); refetchMy(); setSubject(""); setTitleStr(""); setFinding(""); setRecommendation(""); setTxHash(undefined); setTab("browse"); } }, [isSuccess]);

  function doSubmit() {
    writeContract({ address: ADDR, abi: ABI, functionName: "submit", args: [subject as `0x${string}`, titleStr, finding, recommendation, severity] }, { onSuccess: h => setTxHash(h) });
  }

  const total = Number(totalData ?? 0);
  const recentIds = Array.from({ length: Math.min(total, 10) }, (_, i) => total - 1 - i).filter(i => i >= 0);
  const myIdList = (myIds as bigint[]) ?? [];
  const subjectIdList = (subjectIds as bigint[]) ?? [];
  const rep = repScore as any;

  return (
    <div style={{ minHeight: "100vh", background: "#080b14" }}>
      <div style={{ maxWidth: 600, margin: "0 auto", padding: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, color: ACCENT }}>🔍 ArcAudit</div>
            <div style={{ fontSize: 12, color: "#64748b" }}>{total} audits submitted</div>
          </div>
          <ConnectButton />
        </div>

        <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
          {(["browse", "submit", "profile"] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} style={{ flex: 1, padding: 8, borderRadius: 8, border: "none", cursor: "pointer", background: tab === t ? ACCENT : "#1e293b", color: "#fff", fontWeight: 600, fontSize: 13, textTransform: "capitalize" }}>
              {t === "browse" ? "Browse" : t === "submit" ? "Submit Audit" : "Address Lookup"}
            </button>
          ))}
        </div>

        {tab === "browse" && (
          <div>
            {recentIds.length === 0 ? (
              <div style={{ textAlign: "center", color: "#64748b", padding: 40 }}>No audits yet. Submit the first one!</div>
            ) : (
              recentIds.map(id => <AuditCard key={id} id={id} onRefetch={refetch} address={address} />)
            )}
            {address && myIdList.length > 0 && (
              <div style={{ marginTop: 16 }}>
                <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 8 }}>Your submitted audits</div>
                {myIdList.map(id => <AuditCard key={id.toString()} id={Number(id)} onRefetch={refetchMy} address={address} />)}
              </div>
            )}
          </div>
        )}

        {tab === "profile" && (
          <div>
            <div style={{ marginBottom: 16 }}>
              <input value={lookupAddr} onChange={e => setLookupAddr(e.target.value)} placeholder="0x... address to check audit history" style={{ width: "100%", background: "#1e293b", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box" }} />
            </div>
            {lookupAddr.length === 42 && rep && (
              <div style={{ background: "#1e293b", borderRadius: 12, padding: 16, marginBottom: 14 }}>
                <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 10 }}>Reputation: <span style={{ color: ACCENT }}>{shortAddr(lookupAddr)}</span></div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8 }}>
                  {[
                    { label: "Total", val: rep[0].toString(), color: "#94a3b8" },
                    { label: "👍", val: rep[1].toString(), color: "#4ade80" },
                    { label: "👎", val: rep[2].toString(), color: "#ef4444" },
                    { label: "🔴 Critical", val: rep[3].toString(), color: "#ef4444" },
                  ].map(({ label, val, color }) => (
                    <div key={label} style={{ background: "#0f172a", borderRadius: 8, padding: "10px 6px", textAlign: "center" }}>
                      <div style={{ fontSize: 11, color: "#64748b" }}>{label}</div>
                      <div style={{ fontSize: 18, fontWeight: 700, color }}>{val}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {subjectIdList.length > 0 && (
              <div>
                <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 8 }}>Audits for this address ({subjectIdList.length})</div>
                {subjectIdList.map(id => <AuditCard key={id.toString()} id={Number(id)} onRefetch={() => {}} address={address} />)}
              </div>
            )}
          </div>
        )}

        {tab === "submit" && (
          <div style={{ background: "#1e293b", borderRadius: 12, padding: 20 }}>
            {!address ? <div style={{ textAlign: "center", color: "#64748b", padding: 24 }}>Connect wallet to submit</div> : (
              <>
                <div style={{ marginBottom: 12 }}>
                  <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 6 }}>Subject address</div>
                  <input value={subject} onChange={e => setSubject(e.target.value)} placeholder="0x... address being audited" style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box" }} />
                </div>
                <div style={{ marginBottom: 12 }}>
                  <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 6 }}>Severity</div>
                  <div style={{ display: "flex", gap: 6 }}>
                    {SEVERITIES.map((s, i) => (
                      <button key={i} onClick={() => setSeverity(i)} style={{ flex: 1, padding: "7px 4px", borderRadius: 7, border: "2px solid", borderColor: severity === i ? s.color : "#334155", background: severity === i ? s.bg : "transparent", color: severity === i ? s.color : "#64748b", cursor: "pointer", fontSize: 11, fontWeight: severity === i ? 700 : 400 }}>{s.label}</button>
                    ))}
                  </div>
                </div>
                <div style={{ marginBottom: 12 }}>
                  <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 6 }}>Title</div>
                  <input value={titleStr} onChange={e => setTitleStr(e.target.value)} placeholder="Brief audit title" style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box" }} />
                </div>
                <div style={{ marginBottom: 12 }}>
                  <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 6 }}>Finding</div>
                  <textarea value={finding} onChange={e => setFinding(e.target.value)} placeholder="Describe the issue or observation..." rows={3} style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, resize: "vertical", boxSizing: "border-box" }} />
                </div>
                <div style={{ marginBottom: 18 }}>
                  <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 6 }}>Recommendation (optional)</div>
                  <textarea value={recommendation} onChange={e => setRecommendation(e.target.value)} placeholder="How to fix or improve..." rows={2} style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, resize: "vertical", boxSizing: "border-box" }} />
                </div>
                <button onClick={doSubmit} disabled={!subject || !titleStr || !finding || isPending} style={{ width: "100%", padding: 12, background: subject && titleStr && finding ? ACCENT : "#334155", color: "#fff", border: "none", borderRadius: 8, cursor: subject && titleStr && finding ? "pointer" : "not-allowed", fontWeight: 700, fontSize: 15 }}>
                  {isPending ? "Submitting..." : isSuccess ? "✅ Submitted!" : "Submit Audit"}
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
