import { CalendarClock, ChevronDown } from "lucide-react";
import { useEffect, useRef } from "react";
import { CERT_CHECKED, CERT_INFO, CERT_KEYS, type CertKey } from "../../../lib/certInfo";

/** 안내소 — 나라별 대표 인증이 어떻게 결정되고, 언제 바뀌는지 알려 주는 창 */
export function InfoDesk({ cert, onCert, onClose, backTo }: { cert: CertKey | null; onCert: (k: CertKey) => void; onClose: () => void; backTo: string }) {
  const tabs = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = tabs.current, on = box?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (box && on) box.scrollLeft = on.offsetLeft - (box.clientWidth - on.offsetWidth) / 2;
  }, [cert]);
  const back = <div className="qw-act"><button type="button" className={cert ? "qw-go jua" : "qw-pill jua"} style={cert ? undefined : { flex: 1 }} onClick={onClose}>돌아가기: {backTo}</button></div>;
  const pickTabs = (
      <div ref={tabs} data-hello={!cert} className="qw-tabs" role="group" aria-label="인증 고르기">
        {CERT_KEYS.map((k) => <button key={k} type="button" className="jua" aria-pressed={k === cert} onClick={() => onCert(k)}>{CERT_INFO[k].tab}</button>)}
      </div>
  );
  const who = <span className="qw-who jua">안내소 안내원</span>;
  if (!cert) {
    return (
      <>
        {who}
        <div className="qw-scroll qw-talk" style={{ minHeight: 0 }}><p>어서 오세요! 인증이 어떻게 결정되는지, 규정이 언제 바뀌는지 알려 드려요. 어느 인증이 궁금하세요?</p></div>
        {pickTabs}
        {back}
      </>
    );
  }
  const c = CERT_INFO[cert];
  return (
    <>
      {who}
      {pickTabs}
      <div className="qw-scroll qw-info" key={cert}>
        <h2 className="jua">{c.cert}</h2>
        <div className="qw-place">{c.agency}</div>

        <h3 className="jua">어떻게 결정되나요?</h3>
        {c.decide.map((l) => <p key={l}>{l}</p>)}
        <dl>{c.levels.map((l) => <div key={l.grade}><dt>{l.grade}</dt><dd>{l.who}</dd></div>)}</dl>

        <h3 className="jua">규정은 언제 바뀌나요?</h3>
        <div className="qw-cycle jua"><CalendarClock size={24} aria-hidden />{c.rule.cycle}</div>
        {c.rule.lines.map((l) => <p key={l}>{l}</p>)}

        {c.keep.length > 0 && (
          <>
            <h3 className="jua">인증을 받은 뒤 챙길 주기</h3>
            <dl>{c.keep.map((k) => <div key={k.what}><dt>{k.cycle}</dt><dd>{k.what}</dd></div>)}</dl>
          </>
        )}
        {c.missing && <p className="qw-note" style={{ marginTop: 10 }}>{c.missing}</p>}

        <details>
          <summary>출처 {c.sources.length}곳 <ChevronDown size={18} aria-hidden style={{ marginLeft: 4 }} /></summary>
          <p className="qw-note">{CERT_CHECKED}에 확인한 내용이에요. 규정은 바뀔 수 있으니 결정하기 전에 원문을 확인해 주세요.</p>
          {c.sources.map((s) => <a key={s.url} href={s.url} target="_blank" rel="noreferrer">{s.title}{s.kind === "second" ? " (2차 자료, 원문 확인 필요)" : ""}</a>)}
        </details>
      </div>
      {back}
    </>
  );
}
