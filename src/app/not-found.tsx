import Link from 'next/link';
import Icon from '@/components/Icon';

export default function NotFound() {
  return (
    <section className="mx-auto flex min-h-[80svh] max-w-[1200px] flex-col justify-center px-5 md:px-10">
      <div className="font-mono text-xs text-block">404 · page not found</div>
      <h1 className="mt-6 font-display text-[clamp(3rem,10vw,8rem)] leading-[0.9]">
        This page is <span className="text-accent">lying.</span>
      </h1>
      <p className="mt-6 max-w-md text-muted">The other channels agree it doesn’t exist. Let’s go back to something with evidence.</p>
      <Link href="/" className="mt-10 inline-flex w-fit items-center gap-2 rounded-full bg-paper px-5 py-2.5 text-sm font-medium text-ink">
        <Icon name="arrowLeft" size={15} /> Back home
      </Link>
    </section>
  );
}
