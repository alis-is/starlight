<svg viewBox="-200 -110 400 220" aria-hidden="true" class="orbit">
	<defs>
		<path id="ray" d="M0 -70Q5 -5 56 0Q5 5 0 70Q-5 5 -56 0Q-5 -5 0 -70Z" />
	</defs>
	<g stroke="currentColor" stroke-width=".8" fill="none">
		<circle r="86" opacity=".28" stroke-dasharray="2 5" />
		<circle r="72" opacity=".22" />
		<ellipse rx="182" ry="38" transform="rotate(-20)" opacity=".55" />
		<ellipse rx="128" ry="30" transform="rotate(25)" opacity=".25" />
	</g>
	<g fill="currentColor">
		<circle cx="-171" cy="62" r="3" />
		<circle cx="116" cy="54" r="2" />
		<g class="satellite">
			<circle cy="-72" r="4" />
			<circle cy="-72" r="9" fill-opacity=".2" />
			<circle cy="86" r="2.5" />
		</g>
		<use href="#ray" transform="translate(88 -64) scale(.18)" />
		<use href="#ray" transform="translate(-113 -25) scale(.11)" />
		<use href="#ray" transform="translate(-63 78) scale(.13)" />
	</g>
	<use href="#ray" transform="rotate(45) scale(.65)" fill="currentColor" opacity=".75" />
	<use href="#ray" fill="var(--text-color)" />
</svg>

<style lang="sass">
.orbit
	width: 42%
	max-width: 24rem
	color: var(--accent)
	overflow: visible

@media (prefers-reduced-motion: no-preference)
	.satellite
		animation: orbit 32s linear infinite

@keyframes orbit
	from
		transform: rotate(38deg)
	to
		transform: rotate(398deg)
</style>
