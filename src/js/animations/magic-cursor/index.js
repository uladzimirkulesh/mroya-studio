import { MagicCursor } from './class-magic-cursor';

/*-------------------------------------------------------
Init Magic Cursor
-------------------------------------------------------*/
export function initMagicCursor() {
	if ( ! window.gsap?.matchMedia || ! window.gsap?.quickTo ) return;

	const el = document.querySelector( '.magic-cursor' );
	if ( ! el || el.dataset.magicCursorInitialized ) return;
	el.dataset.magicCursorInitialized = 'true';

	const mm = gsap.matchMedia();

	mm.add( '(min-width: 960px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
		const cursor = new MagicCursor( el );
		const controller = new AbortController();

		bindMagicCursorEvents( cursor, controller.signal );

		return () => {
			controller.abort();
			cursor.destroy();
		};
	} );
}

// Magic Cursor Events (delegated, so dynamically added elements work too)
function bindMagicCursorEvents( cursor, signal ) {
	const THUMBNAIL_SELECTOR = '.wp-block-post-featured-image a';
	const HIDE_SELECTOR = 'button, input, textarea, select, summary, label, [contenteditable="true"], [role="button"], .wp-block-button:not(.is-style-more-3):not(.is-style-more-4) a, .comment-reply-link, .post-page-numbers, .wp-block-query-pagination a';
	const EXPAND_SELECTOR = 'a:not(.comment-reply-link):not(.post-page-numbers)';
	const EXPAND_EXCLUDED = '.wp-block-post-featured-image, .wp-block-button:not(.is-style-more-3):not(.is-style-more-4), .wp-block-query-pagination';

	let current = null; // { el, state }

	cursor.onDeactivate = () => {
		current = null;
	};

	function resolveState( target ) {
		if ( ! target?.closest ) return null;

		const thumbnailEl = target.closest( THUMBNAIL_SELECTOR );
		if ( thumbnailEl ) return { el: thumbnailEl, state: 'thumbnail' };

		const hideEl = target.closest( HIDE_SELECTOR );
		if ( hideEl ) return { el: hideEl, state: 'hide' };

		const expandEl = target.closest( EXPAND_SELECTOR );
		if ( expandEl && ! expandEl.closest( EXPAND_EXCLUDED ) ) {
			return { el: expandEl, state: 'expand' };
		}

		return null;
	}

	document.addEventListener( 'pointerover', ( e ) => {
		const next = resolveState( e.target );

		if ( next?.el === current?.el && next?.state === current?.state ) return;
		current = next;

		if ( ! next ) {
			cursor.reset();
		} else if ( next.state === 'thumbnail' ) {
			cursor.thumbnail();
		} else if ( next.state === 'hide' ) {
			cursor.hide();
		} else {
			cursor.expand();
		}
	}, { passive: true, signal } );

	document.addEventListener( 'pointerout', ( e ) => {
		// Leaving the window entirely; moving between elements is
		// handled by pointerover above.
		if ( ! e.relatedTarget && current ) {
			current = null;
			cursor.reset();
		}
	}, { passive: true, signal } );

	document.addEventListener( 'click', ( e ) => {
		const resolved = resolveState( e.target );

		if ( resolved && resolved.state !== 'hide' ) {
			cursor.pulse();
		}
	}, { passive: true, signal } );
}
