"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";
import { Icons } from "@/components/common/icons";
import { docsConfig } from "@/config/docs";

export function MainNav() {
	const pathname = usePathname();

	return (
		<div className="mr-4 hidden lg:flex">
			<Link href="/" className="mr-6 flex items-center space-x-2">
				<Icons.logo className="h-6 w-6" />
				<span className="hidden whitespace-nowrap font-bold sm:inline-block">
					{siteConfig.name}
				</span>
			</Link>
			<nav className="flex items-center space-x-4 whitespace-nowrap text-sm xl:space-x-6 font-medium">
				{docsConfig.mainNav.map((item) => (
					<Link
						key={item.href}
						prefetch={true}
						href={item.href || "#"}
						className={cn(
							"transition-colors hover:text-foreground/80",
							pathname === item.href ? "text-foreground" : "text-foreground/60",
						)}
					>
						{item.title}
					</Link>
				))}
			</nav>
		</div>
	);
}
