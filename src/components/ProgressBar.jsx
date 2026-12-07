export default function ProgressBar({ chapters, currentId }) {
  const currentChapter = chapters.find((c) => c.id === currentId) || chapters[0];

  return (
    <div className="nav-cluster" aria-label="Current page">
      <div className="chapter-hub-btn glass-pill" aria-current="page">
        <span className="chapter-dot-pip" aria-hidden="true" />
        <span>{currentChapter?.label || 'Opening'}</span>
      </div>
    </div>
  );
}
