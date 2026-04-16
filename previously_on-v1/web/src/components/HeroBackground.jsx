"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";

const LiquidEther = dynamic(() => import("@/components/LiquidEther"), {
    ssr: false,
});

export default function HeroBackground() {
    const [enabled, setEnabled] = useState(false);

    useEffect(() => {
        const reducedMotion = window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches;
        const isDesktop = window.innerWidth >= 768;
        setEnabled(!reducedMotion && isDesktop);
    }, []);

    if (!enabled) return null;

    return (
        <LiquidEther
            colors={["#ba8cff", "#F97316", "#DC2626"]}
            mouseForce={20}
            cursorSize={100}
            isViscous={true}
            viscous={30}
            iterationsViscous={32}
            iterationsPoisson={32}
            resolution={0.5}
            isBounce={false}
            autoDemo={true}
            autoSpeed={0.5}
            autoIntensity={2.5}
            takeoverDuration={0.25}
            autoResumeDelay={3000}
            autoRampDuration={0.6}
        />
    );
}
