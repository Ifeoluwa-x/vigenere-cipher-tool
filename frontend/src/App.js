import React, { useEffect, useRef, useState } from 'react';
import { encrypt, decrypt } from './cipher';
import './App.css';

const MODES = {
  encrypt: { run: encrypt, noun: 'ENCRYPTION', past: 'ENCRYPTED', other: 'decrypt' },
  decrypt: { run: decrypt, noun: 'DECRYPTION', past: 'DECRYPTED', other: 'encrypt' },
};

const VigenereCipher = () => {
  const [mode, setMode] = useState('encrypt');
  const [message, setMessage] = useState('');
  const [key, setKey] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [copyStatus, setCopyStatus] = useState('');
  const copyTimer = useRef(null);

  useEffect(() => () => clearTimeout(copyTimer.current), []);

  const { run, noun, past, other } = MODES[mode];

  // A result only describes the inputs it came from, so drop it when they change
  const clearResult = () => {
    setResult(null);
    setError('');
    setCopyStatus('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    clearResult();
    try {
      const start = performance.now();
      const output = run(message, key);
      setResult({ output, duration: performance.now() - start });
    } catch (err) {
      setError(err.message);
    }
  };

  // A finished result becomes the next input; otherwise keep what was typed
  const switchMode = (newMode) => {
    if (newMode === mode) return;
    if (result) setMessage(result.output);
    setMode(newMode);
    clearResult();
  };

  const copyToClipboard = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(result.output);
      } else {
        // The Clipboard API is missing on non-HTTPS pages
        const textarea = document.createElement('textarea');
        textarea.value = result.output;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        const copied = document.execCommand('copy');
        textarea.remove();
        if (!copied) throw new Error('Copy failed');
      }
      setCopyStatus('COPIED!');
    } catch {
      setCopyStatus('COPY FAILED — SELECT THE TEXT MANUALLY');
    }
    clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopyStatus(''), 2500);
  };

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
        {Object.keys(MODES).map((name) => (
          <button
            key={name}
            type="button"
            onClick={() => switchMode(name)}
            className={`toggle-btn ${mode === name ? 'active' : ''}`}
            aria-pressed={mode === name}
          >
            {name.toUpperCase()}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit}>
        <div className="input-group">
          <label htmlFor="message">MESSAGE TO {mode.toUpperCase()}:</label>
          <textarea
            id="message"
            value={message}
            onChange={(e) => {
              setMessage(e.target.value);
              clearResult();
            }}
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
            onChange={(e) => {
              setKey(e.target.value);
              clearResult();
            }}
            required
            autoComplete="off"
            placeholder="Enter your encryption key (any printable characters)"
          />
          <div className="char-count">{key.length} characters</div>
        </div>

        <button type="submit" className="cyber-button" disabled={!message || !key}>
          INITIATE {noun} SEQUENCE
        </button>
      </form>

      {error && <div className="error-message" role="alert">{error}</div>}

      {result && (
        <div id="result" aria-live="polite">
          <h3>{noun} COMPLETE:</h3>

          <div className="process-info">
            <p><strong>Original Length:</strong> {message.length} characters</p>
            <p><strong>Key Length:</strong> {key.length} characters</p>
            <p><strong>Processing Time:</strong> {result.duration < 0.1 ? 'under 0.1' : result.duration.toFixed(1)}ms</p>
          </div>

          <div className="warning-message">
            <span className="warning-icon">⚠️</span>
            WARNING: Without the exact key, this message cannot be {mode === 'encrypt' ? 'decrypted' : 'verified'}!
          </div>

          <div className="output-container">
            <p className="output-label">{past} MESSAGE:</p>
            <div id="outputContent" className="output-content">{result.output}</div>
            <div className="result-actions">
              <button type="button" className="copy-btn" onClick={copyToClipboard}>
                {copyStatus || 'COPY TO CLIPBOARD'}
              </button>
              <button
                type="button"
                className="copy-btn"
                onClick={() => switchMode(other)}
              >
                {other.toUpperCase()} THIS RESULT →
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VigenereCipher;
