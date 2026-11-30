// Owner: PestKill AI status, a connection test, 30-day usage and recent questions.
import { useState } from 'react';
import { CheckCircle, AlertTriangle, Zap, ThumbsUp, ThumbsDown } from 'lucide-react';
import { api } from '../../lib/api';
import { useLoad, State, fmtDate } from './shared';

const AiAdmin = () => {
  const { data, error, loading, reload } = useLoad('/ai/admin/overview');
  const [test, setTest] = useState(null);
  const [testing, setTesting] = useState(false);
  const run = async () => {
    setTesting(true); setTest(null);
    try { setTest(await api('/ai/admin/test', { method: 'POST' })); reload(); } catch (e) { setTest({ ok: false, message: e.message }); }
    setTesting(false);
  };
  const t = data?.totals;
  return (
    <State loading={loading && !data} error={error}>
      {data && (
        <>
          <div className="toolbar">
            <span className="toolbar-count">
              {data.config.configured ? <>Model <code>{data.config.model}</code>{data.config.fallbackModel ? <> · backup <code>{data.config.fallbackModel}</code></> : null}</> : 'No GEMINI_API_KEY on the server: AI answers are off.'}
            </span>
            <button type="button" className="btn btn-primary btn-sm" onClick={run} disabled={testing}><Zap size={15} /> {testing ? 'Testing…' : 'Test connection'}</button>
          </div>
          {test && (
            <p className={`form-error${test.ok ? ' ok' : ''}`} style={test.ok ? { color: '#0A7A55', background: '#EEF9F4', borderColor: '#D7F2E6' } : undefined} role="status">
              {test.ok ? <><CheckCircle size={15} /> Working: {test.model} answered in {(test.latency_ms / 1000).toFixed(1)} s.</> : <><AlertTriangle size={15} /> {test.message || test.detail} {test.detail && test.message ? `(${test.detail})` : ''}</>}
            </p>
          )}
          <div className="kpi-grid" style={{ marginTop: 16 }}>
            <div className="kpi"><span>Answers, last 30 days</span><strong>{t.calls - t.errors}</strong><small>{t.people} people</small></div>
            <div className="kpi"><span>Errors</span><strong>{t.errors}</strong><small>busy, limits or key</small></div>
            <div className="kpi"><span>Average answer time</span><strong>{t.avg_latency ? `${(t.avg_latency / 1000).toFixed(1)} s` : '—'}</strong><small>free tier</small></div>
            <div className="kpi"><span>Feedback</span><strong>{data.feedback.up} <ThumbsUp size={18} /> {data.feedback.down} <ThumbsDown size={18} /></strong><small>helpful / not helpful</small></div>
          </div>
          {data.errors.length > 0 && (
            <div className="table-wrap" style={{ marginBottom: 16 }}>
              <table className="adm-table static">
                <thead><tr><th>Error (30 days)</th><th>Times</th></tr></thead>
                <tbody>{data.errors.map((e) => <tr key={e.error}><td className="clip mono">{e.error}</td><td>{e.n}</td></tr>)}</tbody>
              </table>
            </div>
          )}
          <State empty={data.recent.length === 0 && 'No questions yet. They appear here once visitors use the chat button.'}>
            <div className="table-wrap">
              <table className="adm-table static">
                <thead><tr><th>When</th><th>Question</th><th>Answer</th><th /></tr></thead>
                <tbody>
                  {data.recent.map((r, i) => (
                    <tr key={i}>
                      <td className="nowrap">{fmtDate(r.created_at)}</td>
                      <td>{r.question}</td>
                      <td className="clip">{r.answer.slice(0, 220)}{r.answer.length > 220 ? '…' : ''}</td>
                      <td>{r.rating === 1 ? <ThumbsUp size={15} /> : r.rating === -1 ? <ThumbsDown size={15} /> : null}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </State>
        </>
      )}
    </State>
  );
};

export default AiAdmin;
