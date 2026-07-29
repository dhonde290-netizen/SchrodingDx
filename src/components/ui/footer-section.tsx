'use client';
import React from 'react';
import type { ComponentProps, ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Dna, GithubIcon, LinkedinIcon, TwitterIcon, YoutubeIcon } from 'lucide-react';

interface FooterLink {
	title: string;
	href: string;
	icon?: React.ComponentType<{ className?: string }>;
}

interface FooterSection {
	label: string;
	links: FooterLink[];
}

const footerLinks: FooterSection[] = [
	{
		label: 'Platform Tools',
		links: [
			{ title: 'gRNA Designer', href: '#paramForm' },
			{ title: '3D Biomolecular Viewer', href: '#gene-viewer' },
			{ title: 'Off-Target Scoring', href: '#guide-table' },
			{ title: 'PCR & Vector Primers', href: '#primers' },
		],
	},
	{
		label: 'Scientific Resources',
		links: [
			{ title: 'CRISPOR Manual', href: 'https://crispor.gi.ucsc.edu/manual/' },
			{ title: 'Doench 2016 Paper', href: 'http://www.nature.com/nbt/journal/v34/n2/full/nbt.3437.html' },
			{ title: 'Hsu et al. 2013', href: 'http://dx.doi.org/10.1038/nbt.2647' },
			{ title: 'UCSC Genome Browser', href: 'http://genome.ucsc.edu/' },
		],
	},
	{
		label: 'Documentation & Support',
		links: [
			{ title: 'API Documentation', href: '/docs' },
			{ title: 'About Us', href: '/about' },
			{ title: 'Privacy Policy', href: '/privacy' },
			{ title: 'Terms of Service', href: '/terms' },
		],
	},
	{
		label: 'Social & Code',
		links: [
			{ title: 'GitHub Repo', href: 'https://github.com/dhonde290-netizen/gene-editing', icon: GithubIcon },
			{ title: 'Twitter / X', href: '#', icon: TwitterIcon },
			{ title: 'YouTube', href: '#', icon: YoutubeIcon },
			{ title: 'LinkedIn', href: '#', icon: LinkedinIcon },
		],
	},
];

export function Footer() {
	return (
		<footer className="md:rounded-t-6xl relative w-full max-w-6xl mx-auto flex flex-col items-center justify-center rounded-t-4xl border-t border-cyan-500/20 bg-[radial-gradient(35%_128px_at_50%_0%,theme(backgroundColor.white/8%),transparent)] px-6 py-12 lg:py-16">
			<div className="bg-cyan-400/30 absolute top-0 right-1/2 left-1/2 h-px w-1/3 -translate-x-1/2 -translate-y-1/2 rounded-full blur" />

			<div className="grid w-full gap-8 xl:grid-cols-3 xl:gap-8">
				<AnimatedContainer className="space-y-4">
					<div className="flex items-center gap-3">
						<div className="p-2 rounded-lg bg-gradient-to-r from-cyan-500 to-purple-500 text-white">
							<Dna className="size-6" />
						</div>
						<span className="font-bold text-lg text-cyan-400">Gene Editing Platform</span>
					</div>
					<p className="text-muted-foreground mt-4 text-sm max-w-xs leading-relaxed">
						© {new Date().getFullYear()} Gene Editing Platform. Powered by CRISPOR Engine, PyTorch, and WebGPU 3D Acceleration.
					</p>
				</AnimatedContainer>

				<div className="mt-10 grid grid-cols-2 gap-8 md:grid-cols-4 xl:col-span-2 xl:mt-0">
					{footerLinks.map((section, index) => (
						<AnimatedContainer key={section.label} delay={0.1 + index * 0.1}>
							<div className="mb-10 md:mb-0">
								<h3 className="text-xs font-bold uppercase tracking-wider text-cyan-400">{section.label}</h3>
								<ul className="text-muted-foreground mt-4 space-y-2 text-sm">
									{section.links.map((link) => (
										<li key={link.title}>
											<a
												href={link.href}
												target={link.href.startsWith('http') ? '_blank' : '_self'}
												rel={link.href.startsWith('http') ? 'noopener noreferrer' : ''}
												className="hover:text-cyan-300 inline-flex items-center transition-all duration-300"
											>
												{link.icon && <link.icon className="me-1 size-4" />}
												{link.title}
											</a>
										</li>
									))}
								</ul>
							</div>
						</AnimatedContainer>
					))}
				</div>
			</div>
		</footer>
	);
};

type ViewAnimationProps = {
	delay?: number;
	className?: ComponentProps<typeof motion.div>['className'];
	children: ReactNode;
};

function AnimatedContainer({ className, delay = 0.1, children }: ViewAnimationProps) {
	const shouldReduceMotion = useReducedMotion();

	if (shouldReduceMotion) {
		return children;
	}

	return (
		<motion.div
			initial={{ filter: 'blur(4px)', translateY: -8, opacity: 0 }}
			whileInView={{ filter: 'blur(0px)', translateY: 0, opacity: 1 }}
			viewport={{ once: true }}
			transition={{ delay, duration: 0.8 }}
			className={className}
		>
			{children}
		</motion.div>
	);
};
