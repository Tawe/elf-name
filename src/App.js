import React, {useEffect, useLayoutEffect, useRef, useState} from 'react';
import './App.css';
import {getElfName} from './elfNameUtils';
import {createElfBadge, getElfEmployeeNumber, getWorkshopJob} from './elfBadge';

import {loadElfPortrait} from './elfPortrait';
import elfNames from './elfNames.json';

const { months, letters } = elfNames;

function App() {
  const [elfName, setElfName] = useState('');
  const [formStatus, setFormStatus] = useState('');
  const [showCard, setShowCard] = useState(false);
  const [cardMinHeight, setCardMinHeight] = useState(0);
  const shellRef = useRef(null);
  const contentRef = useRef(null);
  const previousHeight = useRef(null);
  const formPanel = useRef(null);
  const cardPanel = useRef(null);
  const portraitRequest = useRef(null);
  const [portraitStatus, setPortraitStatus] = useState('');
  const [badgeImage, setBadgeImage] = useState('');
  const [loadingBadgeImage, setLoadingBadgeImage] = useState('');
  const [badgeStatus, setBadgeStatus] = useState('');
  const [selectedLetter, setSelectedLetter] = useState('a');
  const [selectedMonth, setSelectedMonth] = useState('january');

  useEffect(() => () => portraitRequest.current?.abort(), []);

  useLayoutEffect(() => {
    const startHeight = previousHeight.current;
    if (startHeight === null) return;
    previousHeight.current = null;

    const shell = shellRef.current;
    const content = contentRef.current;
    const target = (showCard ? cardPanel : formPanel).current;
    const focusPanel = () => target.focus({ preventScroll: true });
    if (typeof shell.animate !== 'function' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      focusPanel();
      return;
    }

    const endHeight = shell.getBoundingClientRect().height;
    const resizeDuration = 240;
    const resize = shell.animate(
      { height: [`${startHeight}px`, `${endHeight}px`] },
      { duration: resizeDuration, easing: 'ease-in-out' }
    );
    const reveal = content.animate(
      { opacity: [0, 1] },
      { delay: resizeDuration, duration: 180, easing: 'ease-out', fill: 'backwards' }
    );
    content.inert = true;
    reveal.finished.then(() => {
      content.inert = false;
      focusPanel();
    }).catch(() => {});

    return () => {
      resize.cancel();
      reveal.cancel();
      content.inert = false;
    };
  }, [showCard]);

  const switchPanel = (nextShowsCard) => {
    previousHeight.current = shellRef.current.getBoundingClientRect().height;
    if (nextShowsCard) {
      setCardMinHeight(contentRef.current.getBoundingClientRect().height + 20);
    }
    setShowCard(nextShowsCard);
  };

  const handleGenerate = async (event) => {
    event.preventDefault();
    const name = getElfName(selectedLetter, selectedMonth, months, letters);

    try {
      const card = createElfBadge(name);
      const loadingCard = createElfBadge(name, null, { reservePortrait: true });
      setElfName(name);
      setBadgeImage(card);
      setLoadingBadgeImage(loadingCard);
    } catch {
      setFormStatus('The employee card could not be created. Please try again.');
      return;
    }

    portraitRequest.current?.abort();
    const request = new AbortController();
    portraitRequest.current = request;
    setPortraitStatus('');
    setFormStatus('');
    setBadgeStatus('');
    switchPanel(true);

    try {
      const image = await loadElfPortrait(name, request.signal);
      if (request.signal.aborted) return;
      setBadgeImage(createElfBadge(name, image));
    } catch {
      if (!request.signal.aborted) setPortraitStatus('Portrait unavailable.');
    } finally {
      if (!request.signal.aborted) setLoadingBadgeImage('');
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(elfName);
      setBadgeStatus('Elf name copied.');
    } catch {
      setBadgeStatus('Clipboard unavailable. You can still share or download the card.');
    }
  };

  const handleShareBadge = async () => {
    try {
      const bytes = Uint8Array.from(atob(badgeImage.split(',')[1]), (character) => character.charCodeAt(0));
      const file = new File([bytes], 'north-pole-employee-badge.png', { type: 'image/png' });
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ title: `${elfName} · North Pole Elf Badge`, files: [file] });
      } else if (navigator.clipboard?.write && typeof ClipboardItem !== 'undefined') {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': file })]);
        setBadgeStatus('Card copied. Paste it into your chat to share it.');
      } else {
        setBadgeStatus('Use Download PNG to save the card and attach it to your message.');
      }
    } catch (error) {
      if (error.name !== 'AbortError') {
        setBadgeStatus('Use Download PNG to save the card and attach it to your message.');
      }
    }
  };

  const monthOptions = months.map(({month}) => (
    <option key={month} value={month}>{month}</option>
  ));
  const letterOptions = letters.map(({letter}) => (
    <option key={letter} value={letter}>{letter}</option>
  ));

  return (
     <main ref={shellRef} className="App" role="main">
        <div ref={contentRef} className="wrapper" style={showCard ? { minHeight: cardMinHeight } : undefined}>
          <header>
            <h1>{showCard ? '🎄 North Pole Employee Card 🎄' : '🎄 Hit Submit to see your Elf Badge 🎄'}</h1>
          </header>
          <div className="panel-frame">
            <section
              ref={cardPanel}
              className="badge-panel"
              tabIndex={-1}
              aria-label="Your employee card"
              aria-hidden={!showCard}
              inert={showCard ? undefined : ''}
            >
              <div className="badge-art">
                {badgeImage && <img src={loadingBadgeImage || badgeImage} alt={`North Pole employee badge for ${elfName}, employee number ${getElfEmployeeNumber(elfName)}, workshop job ${getWorkshopJob(elfName)}`} />}
                <div className="badge-portrait-status" role="status">
                  {loadingBadgeImage && (
                    <>
                      <span className="badge-portrait-spinner" aria-hidden="true" />
                      <span>Creating portrait…</span>
                    </>
                  )}
                </div>
              </div>
              <div className="badge-actions">
                <button type="button" className="badge-share" onClick={handleShareBadge}>Share card</button>
                <div className="badge-secondary-actions">
                  <button type="button" className="badge-text-action" onClick={handleCopy}>Copy elf name</button>
                  <a className="badge-text-action" href={badgeImage || undefined} download="north-pole-employee-badge.png">Download PNG</a>
                </div>
              </div>
              <p role="status" className="badge-status">{badgeStatus || portraitStatus}</p>
              <button
                type="button"
                className="badge-text-action"
                onClick={() => switchPanel(false)}
              >
                Make another card
              </button>
            </section>
            <form
              ref={formPanel}
              className="elf-form"
              tabIndex={-1}
              onSubmit={handleGenerate}
              aria-label="Elf name generator form"
              aria-hidden={showCard}
              inert={showCard ? '' : undefined}
            >
              <div>
                <label htmlFor="letter-select">Select the first letter of your first name</label>
                <select
                  id="letter-select"
                  value={selectedLetter}
                  onChange={(e) => setSelectedLetter(e.target.value)}
                  className="select-dropdown"
                  aria-label="First letter of your first name"
                >
                  {letterOptions}
                </select>
              </div>
              <div>
                <label htmlFor="month-select">Select the Month you were born in</label>
                <select
                  id="month-select"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="select-dropdown"
                  aria-label="Month you were born"
                >
                  {monthOptions}
                </select>
              </div>
              <button type="submit">Submit</button>
              <p role="status" className="form-status">{formStatus}</p>
            </form>
          </div>
      </div>
    </main>
  );
}

export default App;
