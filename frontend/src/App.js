import React, { useEffect, useRef, useState } from 'react';
import './App.css';

// Point this at a local backend with REACT_APP_API_URL=http://localhost:5000
// in frontend/.env.local; production keeps using the Render deployment.
const API_BASE = (
  process.env.REACT_APP_API_URL || 'https://vigenere-cipher-tool.onrender.com'
).replace(/\/$/, '');

// Render's free tier can take a while to wake up, so allow for a cold
// start instead of hanging forever.
const REQUEST_TIMEOUT_MS = 60000;

const VigenereCipher = () => {
  const [message, setMessage] = useState('');
  const [key, setKey] = useState('');
  const [mode, setMode] = useState('encrypt'); // 'encrypt' or 'decrypt'
  // One result snapshot, captured at submit time, so the lengths and
  // timing shown always belong to the output below them — even if the
  // inputs are edited afterwards.
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [copyStatus, setCopyStatus] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const copyTimer = useRef(null);

  useEffect(() => {
    if (!isLoading) return undefined;
    const interval = setInterval(() => {
      // Ease toward 95% and wait there; only a real response finishes it.
      setProgress((prev) => (prev >= 95 ? prev : prev + Math.max(1, Math.round((95 - prev) / 8))));
    }, 200);
    return () => clearInterval(interval);
  }, [isLoading]);

  useEffect(() => () => clearTimeout(copyTimer.current), []);

  const clearFeedback = () => {
    setError('');
    setCopyStatus('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isLoading) return;

    const submittedMode = mode;
    const submittedMessage = message;
    const submittedKey = key;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    const startTime = performance.now();

    setIsLoading(true);
    setProgress(0);
    clearFeedback();

    try {
      const response = await fetch(`${API_BASE}/${submittedMode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: submittedMessage, key: submittedKey }),
        signal: controller.signal,
      });

      const data = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(data?.error || `Request failed (${response.status}). Please try again.`);
      }

      setResult({
        mode: submittedMode,
        text: submittedMode === 'encrypt' ? data.encrypted_message : data.decrypted_message,
        originalLength: data.original_length ?? submittedMessage.length,
        keyLength: data.key_length ?? submittedKey.length,
        durationMs: Math.round(performance.now() - startTime),
      });
      setProgress(100);
    } catch (err) {
      setResult(null);
      setError(
        err.name === 'AbortError'
          ? 'The server took too long to respond. It may still be waking up — please try again.'
          : err.message || 'Something went wrong. Please try again.'
      );
    } finally {
      clearTimeout(timeout);
      setIsLoading(false);
    }
  };

  const copyToClipboard = async (text) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        // Fallback for non-secure contexts where the Clipboard API is absent.
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopyStatus('COPIED!');
    } catch {
      setCopyStatus('COPY FAILED — SELECT THE TEXT MANUALLY');
    }
    clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopyStatus(''), 2500);
  };

  // Switching modes keeps the flow going: a finished result becomes the
  // next input (encrypt -> decrypt to verify, or back again) with the
  // same key. With no result yet, whatever was typed is kept instead of
  // being thrown away.
  const switchMode = (newMode) => {
    if (newMode === mode || isLoading) return;
    if (result) setMessage(result.text);
    setMode(newMode);
    setResult(null);
    setProgress(0);
    clearFeedback();
  };

  const otherMode = mode === 'encrypt' ? 'decrypt' : 'encrypt';
  const canSubmit = message.length > 0 && key.length > 0 && !isLoading;

  return (
    <div className="cyber-terminal">
      <div className="scanlines"></div>
      <div className="terminal-header">
        <div className="terminal-dots">
          <div className="dot dot-red"></div>
          <div className="dot dot-yellow"></div>
          <div className="dot dot-green"></div>
        </div>
        <div>VIGENÈRE TERMINAL v3.56.0</div>
        <div className="terminal-dots" style={{ visibility: 'hidden' }}>
          <div className="dot"></div>
          <div className="dot"></div>
          <div className="dot"></div>
        </div>
      </div>

      <h1>NEON VIGENÈRE {mode.toUpperCase()}</h1>

      <div className="mode-toggle">
        {['encrypt', 'decrypt'].map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => switchMode(option)}
            className={`toggle-btn ${mode === option ? 'active' : ''}`}
            aria-pressed={mode === option}
            disabled={isLoading}
          >
            {option.toUpperCase()}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit}>
        <div className="input-group">
          <label htmlFor="message">
            {mode === 'encrypt' ? 'MESSAGE TO ENCRYPT:' : 'MESSAGE TO DECRYPT:'}
          </label>
          <textarea
            id="message"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            required
            placeholder={mode === 'encrypt'
              ? 'Enter your classified message here...'
              : 'Enter your encrypted message here...'}
          />
          <div className="char-count">{message.length} characters</div>
        </div>
        <div className="input-group">
          <label htmlFor="key">VIGENÈRE CIPHER KEY:</label>
          <input
            type="text"
            id="key"
            value={key}
            onChange={(e) => setKey(e.target.value)}
            required
            autoComplete="off"
            placeholder="Enter your encryption key (any printable characters)"
          />
          <div className="char-count">{key.length} characters</div>
        </div>

        {isLoading && (
          <div className="progress-container" role="progressbar" aria-valuenow={progress} aria-valuemin="0" aria-valuemax="100">
            <div className="progress-bar" style={{ width: `${progress}%` }}>
              <span className="progress-text">{progress}%</span>
            </div>
          </div>
        )}

        <button type="submit" className="cyber-button" disabled={!canSubmit}>
          {isLoading
            ? `${mode === 'encrypt' ? 'ENCRYPTING' : 'DECRYPTING'}...`
            : `INITIATE ${mode === 'encrypt' ? 'ENCRYPTION' : 'DECRYPTION'} SEQUENCE`}
        </button>
      </form>

      {error && <div className="error-message" role="alert">{error}</div>}

      {result && (
        <div id="result" aria-live="polite">
          <h3>{result.mode === 'encrypt' ? 'ENCRYPTION COMPLETE:' : 'DECRYPTION COMPLETE:'}</h3>

          <div className="process-info">
            <p><strong>Original Length:</strong> {result.originalLength} characters</p>
            <p><strong>Key Length:</strong> {result.keyLength} characters</p>
            <p><strong>Processing Time:</strong> {result.durationMs}ms</p>
          </div>

          <div className="warning-message">
            <span className="warning-icon">⚠️</span>
            WARNING: Without the exact key, this message cannot be {result.mode === 'encrypt' ? 'decrypted' : 'verified'}!
          </div>

          <div className="output-container">
            <p className="output-label">
              {result.mode === 'encrypt' ? 'ENCRYPTED MESSAGE:' : 'DECRYPTED MESSAGE:'}
            </p>
            <div id="outputContent" className="output-content">
              {result.text}
            </div>
            <div className="result-actions">
              <button
                type="button"
                className="copy-btn"
                onClick={() => copyToClipboard(result.text)}
              >
                {copyStatus || 'COPY TO CLIPBOARD'}
              </button>
              <button
                type="button"
                className="copy-btn"
                onClick={() => switchMode(otherMode)}
              >
                {otherMode === 'decrypt' ? 'DECRYPT THIS RESULT →' : 'ENCRYPT THIS RESULT →'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VigenereCipher;
