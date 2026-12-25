"use client";

/* eslint-disable @next/next/no-img-element */
import { friends } from "@/lib/site";
import { useEffect, useState } from "react";

export default function FriendGrid() {
  const [list, setList] = useState(friends);
  const [shuffled, setShuffled] = useState(false);
  useEffect(() => {
    const next = [...friends];
    for (let i = next.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [next[i], next[j]] = [next[j], next[i]];
    }
    setList(next);
    setShuffled(true);
  }, []);
  return (
    <div className="allies" style={{ marginTop: 64, opacity: shuffled ? 1 : 0, transition: "opacity .4s" }}>
      {list.map((f, i) => (
        <a
          key={f.url}
          className="ally corners"
          href={f.url}
          target="_blank"
          rel="noreferrer noopener"
          data-reveal
          style={{ ["--d" as string]: `${i * 60}ms` }}
          data-peek={f.shot ? undefined : f.url}
          data-peek-img={f.shot}
          data-peek-label={new URL(f.url).hostname}
        >
          {f.avatar ? <img src={f.avatar} alt="" width={56} height={56} /> : <span className="av" aria-hidden="true">{f.name[0]}</span>}
          <span style={{ minWidth: 0 }}>
            <b>{f.name}</b>
            <p>{f.description}</p>
          </span>
        </a>
      ))}
    </div>
  );
}
