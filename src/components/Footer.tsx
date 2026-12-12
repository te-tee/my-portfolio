export default function Footer() {
  return (
    <footer className="flip border-t border-line">
      <div className="mx-auto flex max-w-[1400px] flex-col gap-3 px-5 py-8 font-mono text-[11px] text-faint md:flex-row md:items-center md:justify-between md:px-10">
        <span>© {new Date().getFullYear()} Phyo Wai Lin</span>
        <span>
          Next.js · hand-written canvas demos · no trackers, no cookies ·{' '}
          <a href="https://github.com/te-tee/my-portfolio" target="_blank" rel="noreferrer" className="link-u hover:text-paper">
            source
          </a>
        </span>
      </div>
    </footer>
  );
}
