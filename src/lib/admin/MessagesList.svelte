<script lang="ts">
	import type { AdminRow } from './row';
	import type { RsvpStatus } from '$lib/rsvp/types';
	import { formatTimestamp } from './format';
	import { filterMessages } from './messages';

	interface Props {
		/**
		 * Already filtered to notes and sorted newest first by `guestMessages`.
		 *
		 * Not `GuestList` or rows: the page derives the message list once from the
		 * loaded rows, and this component is only the search and the rendering.
		 */
		messages: AdminRow[];
	}

	let { messages }: Props = $props();

	let query = $state('');

	/** In memory over the few hundred rows already loaded; no extra read. */
	const shown = $derived(filterMessages(messages, query));

	const STATUS: Record<RsvpStatus, string> = {
		attending: 'border-forest-700/50 text-forest-700',
		declined: 'border-oxblood/40 text-oxblood',
		pending: 'border-gold/30 text-ink/50'
	};

	const ACTION =
		'rounded-full border border-gold/30 px-5 py-3 font-body text-[10px] font-medium tracking-[0.28em] text-gold-deep uppercase transition hover:opacity-80';
</script>

<!--
	The messages view, rendered from the same rows as the guest list.

	One list at every width rather than the guest list's table-plus-cards split:
	a message is prose, not columns, and a second hidden rendering only doubles
	the DOM for no gain. Full text is shown rather than clamped with `LongText` —
	reading these together is the reason to open this view, so hiding the end of
	each one behind a click would defeat it.
-->
<section class="flex flex-col gap-4">
	{#if messages.length > 0}
		<div class="flex flex-col gap-3 sm:flex-row sm:items-center">
			<label class="flex-1">
				<span class="sr-only">Search guest messages</span>
				<input
					type="search"
					bind:value={query}
					placeholder="Search a name or a message"
					class="w-full rounded-full border border-gold/30 bg-ivory px-5 py-3 font-body text-sm text-ink placeholder:text-ink/40"
				/>
			</label>
		</div>

		<p class="font-body text-[11px] text-ink/50" aria-live="polite">
			{#if shown.length === messages.length}
				Showing all {messages.length}
				{messages.length === 1 ? 'message' : 'messages'}.
			{:else}
				Showing {shown.length} of {messages.length}
				{messages.length === 1 ? 'message' : 'messages'}.
			{/if}
		</p>
	{/if}

	{#if messages.length === 0}
		<p
			class="rounded-2xl border border-gold/20 px-5 py-8 text-center font-display text-lg text-ink/50"
		>
			No messages from guests yet.
		</p>
	{:else if shown.length === 0}
		<div class="rounded-2xl border border-gold/20 px-5 py-8 text-center">
			<p class="font-display text-lg text-ink/50">
				No messages match “{query.trim()}”.
			</p>

			<button type="button" onclick={() => (query = '')} class="{ACTION} mt-4">
				Show all messages
			</button>
		</div>
	{:else}
		<ul class="divide-y divide-gold/10 rounded-2xl border border-gold/20">
			{#each shown as message (message.code)}
				<li class="px-4 py-4 {message.active ? '' : 'opacity-50'}">
					<div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
						<p class="font-body text-sm text-ink">
							{message.householdName}
							{#if !message.active}
								<span class="ml-2 text-[9px] tracking-[0.18em] text-ink/40 uppercase">
									Archived
								</span>
							{/if}
						</p>

						<div class="flex flex-wrap items-center gap-3">
							<span
								class="rounded-full border px-2 py-0.5 text-[9px] tracking-[0.18em] uppercase {STATUS[
									message.status
								]}"
							>
								{message.status}
							</span>

							{#if message.respondedAt}
								<time
									datetime={message.respondedAt.toISOString()}
									class="font-body text-[11px] text-ink/50"
								>
									{formatTimestamp(message.respondedAt)}
								</time>
							{/if}
						</div>
					</div>

					<p
						class="mt-3 font-body text-sm leading-relaxed break-words whitespace-pre-wrap text-ink"
					>
						{message.message}
					</p>
				</li>
			{/each}
		</ul>
	{/if}
</section>
