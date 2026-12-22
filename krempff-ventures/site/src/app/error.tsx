"use client";
export default function ErrorPage({ reset }: { reset: () => void }) { return <main className="wrap band"><h1>Un problème technique est survenu</h1><p>La page n&apos;a pas pu être chargée. Vos données n&apos;ont pas été modifiées.</p><button className="btn" onClick={reset}>Réessayer</button></main>; }
