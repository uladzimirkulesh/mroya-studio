import { MagicCursor } from './class-magic-cursor';

const SELECTOR_THUMBNAIL = '.wp-block-post-featured-image a';
const SELECTOR_HIDE = 'button, input, textarea, .wp-block-button:not(.is-style-more-3):not(.is-style-more-4) a, .comment-reply-link, .post-page-numbers, .wp-block-query-pagination a';
const SELECTOR_LINK = 'a:not(.comment-reply-link):not(.post-page-numbers)';
const SELECTOR_LINK_EXCLUDED = '.wp-block-post-featured-image, .wp-block-button:not(.is-style-more-3):not(.is-style-more-4), .wp-block-query-pagination';

/*-------------------------------------------------------
Init Magic Cursor
-------------------------------------------------------*/
export function initMagicCursor() {
	const el = document.querySelector( '.magic-cursor' );
	if ( ! el ) {
		return;
	}

	const mm = gsap.matchMedia();

	// Only for a fine pointer on wide screens, and only without reduced motion.
	mm.add(
		'(min-width: 960px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)',
		() => {
			const cursor = new MagicCursor( el );
			const unbind = bindMagicCursorEvents( cursor );

			// Cleanup when the media query stops matching.
			return () => {
				unbind();
				cursor.destroy();
			};
		},
	);
}

/*-------------------------------------------------------
Resolve what the pointer is over
-------------------------------------------------------*/
function resolveTarget( node ) {
	if ( ! ( node instanceof Element ) ) {
		return null;
	}

	const thumbnail = node.closest( SELECTOR_THUMBNAIL );
	if ( thumbnail ) {
		return { type: 'thumbnail', el: thumbnail };
	}

	const hide = node.closest( SELECTOR_HIDE );
	if ( hide ) {
		return { type: 'hide', el: hide };
	}

	const link = node.closest( SELECTOR_LINK );
	if ( link && ! link.closest( SELECTOR_LINK_EXCLUDED ) ) {
		return { type: 'link', el: link };
	}

	return null;
}

/*-------------------------------------------------------
Magic Cursor Events (delegated)
-------------------------------------------------------*/
function bindMagicCursorEvents( cursor ) {
	let current = null;

	const enter = ( { type } ) => {
		if ( type === 'thumbnail' ) {
			cursor.thumbnail();
			cursor.addState( 'blurred' );
		} else if ( type === 'hide' ) {
			cursor.hide();
		} else {
			cursor.expand();
		}
	};

	const leave = ( { type } ) => {
		cursor.reset();
		if ( type === 'thumbnail' ) {
			cursor.removeState( 'blurred' );
		}
	};

	const update = ( next ) => {
		if ( current?.el === next?.el ) {
			return;
		}

		if ( current ) {
			leave( current );
		}
		if ( next ) {
			enter( next );
		}

		current = next;
	};

	const onOver = ( e ) => update( resolveTarget( e.target ) );

	// The pointer left the document: reset the current state.
	const onOut = ( e ) => {
		if ( ! e.relatedTarget ) {
			update( null );
		}
	};

	const onClick = () => {
		if ( current?.type === 'link' ) {
			cursor.pulse();
		}
		if ( current?.type === 'thumbnail' ) {
			cursor.pulse( 1, 0.8 );
		}
	};

	document.addEventListener( 'mouseover', onOver );
	document.addEventListener( 'mouseout', onOut );
	document.addEventListener( 'click', onClick );

	return () => {
		document.removeEventListener( 'mouseover', onOver );
		document.removeEventListener( 'mouseout', onOut );
		document.removeEventListener( 'click', onClick );
		current = null;
	};
}
