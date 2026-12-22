/*-------------------------------------------------------
Magic Cursor
-------------------------------------------------------*/
const CURSOR_STATES = {
	default: {
		scale: 0.1,
		autoAlpha: 1,
		backgroundColor: 'var(--wp--custom--color--cursor)',
	},
	expand: {
		scale: 0.8,
		autoAlpha: 0.07,
		backgroundColor: 'var(--wp--custom--color--cursor)',
	},
	hide: {
		scale: 0.3,
		autoAlpha: 0,
		backgroundColor: 'var(--wp--custom--color--cursor)',
	},
	thumbnail: {
		scale: 1,
		autoAlpha: 1,
		backgroundColor: 'rgba(0, 0, 0, 0.3)',
	},
};

export class MagicCursor {
	constructor( rootEl ) {
		this.root = rootEl;
		this.controller = new AbortController();
		this.state = 'default';
		this.activated = false;
		this.activationTimer = null;

		gsap.set( this.root, { xPercent: -50, yPercent: -50, scale: CURSOR_STATES.default.scale } );

		this.xTo = gsap.quickTo( this.root, 'x', { duration: 0.25, ease: 'power2.out' } );
		this.yTo = gsap.quickTo( this.root, 'y', { duration: 0.25, ease: 'power2.out' } );

		this.enablePointerTracking();
	}

	/*-------------------------------------------------------
	Core movement
	-------------------------------------------------------*/
	enablePointerTracking() {
		const { signal } = this.controller;

		window.addEventListener( 'pointermove', ( e ) => {
			if ( e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen' ) return;

			if ( ! this.activated && ! this.activationTimer ) {
				// First move after init/leave: place the cursor directly
				// under the pointer instead of trailing across the screen.
				gsap.set( this.root, { x: e.clientX, y: e.clientY } );

				this.activationTimer = setTimeout( () => {
					this.activationTimer = null;
					this.activated = true;
					this.root.classList.add( 'is-active' );
				}, 250 );
			}

			this.xTo( e.clientX );
			this.yTo( e.clientY );
		}, { passive: true, signal } );

		const deactivate = () => this.deactivate();

		document.documentElement.addEventListener( 'pointerleave', deactivate, { signal } );
		window.addEventListener( 'blur', deactivate, { signal } );
		window.addEventListener( 'pointercancel', deactivate, { signal } );
		document.addEventListener( 'visibilitychange', () => {
			if ( document.hidden ) deactivate();
		}, { signal } );
	}

	deactivate() {
		clearTimeout( this.activationTimer );
		this.activationTimer = null;
		this.activated = false;

		this.root.classList.remove( 'is-active' );
		this.setState( 'default', true );
		this.onDeactivate?.();
	}

	destroy() {
		this.controller.abort();
		clearTimeout( this.activationTimer );
		this.activationTimer = null;
		this.activated = false;
		this.state = 'default';

		gsap.killTweensOf( this.root );
		this.setLabel();
		this.root.classList.remove( 'is-active', 'state--blurred' );
		gsap.set( this.root, { clearProps: 'transform,opacity,visibility,backgroundColor' } );
	}

	/*-------------------------------------------------------
	Inner labels
	-------------------------------------------------------*/
	setLabel( content = null ) {
		this.root.querySelector( '.magic-cursor__label' )?.remove();
		if ( ! content ) return;

		const inner = document.createElement( 'div' );
		inner.className = 'magic-cursor__label';
		inner.textContent = content;
		this.root.appendChild( inner );
	}

	/*-------------------------------------------------------
	Animations (pulse, expand, etc.)
	-------------------------------------------------------*/
	setState( state, immediate = false ) {
		const config = CURSOR_STATES[ state ] ?? CURSOR_STATES.default;
		this.state = state in CURSOR_STATES ? state : 'default';

		this.setLabel(
			this.state === 'thumbnail'
				? ( window.wp?.i18n?.__( '[ Open ]', 'mroya-studio' ) ?? '[ Open ]' )
				: null
		);
		this.root.classList.toggle( 'state--blurred', this.state === 'thumbnail' );

		if ( immediate ) {
			gsap.killTweensOf( this.root, 'scale,autoAlpha,backgroundColor' );
			gsap.set( this.root, config );
			return;
		}

		gsap.to( this.root, {
			...config,
			duration: 0.25,
			ease: gsap.defaults().ease,
			overwrite: 'auto',
		} );
	}

	expand() {
		this.setState( 'expand' );
	}

	pulse() {
		const target = CURSOR_STATES[ this.state ].scale * ( this.state === 'thumbnail' ? 0.8 : 0.75 );

		gsap.to( this.root, {
			scale: target,
			duration: 0.05,
			yoyo: true,
			repeat: 1,
			ease: 'none',
			overwrite: 'auto',
			onComplete: () => {
				// Settle on the current state's scale, even if the
				// state changed while the pulse was running.
				gsap.to( this.root, {
					scale: CURSOR_STATES[ this.state ].scale,
					duration: 0.1,
					ease: gsap.defaults().ease,
					overwrite: 'auto',
				} );
			},
		} );
	}

	hide() {
		this.setState( 'hide' );
	}

	thumbnail() {
		this.setState( 'thumbnail' );
	}

	reset() {
		this.setState( 'default' );
	}
}
