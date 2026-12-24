/*-------------------------------------------------------
Magic Cursor
-------------------------------------------------------*/
export class MagicCursor {
	constructor( rootEl ) {
		this.root = rootEl;
		this.isVisible = false;
		this.showTimer = null;

		this.onMove = this.onMove.bind( this );
		this.onLeaveWindow = this.onLeaveWindow.bind( this );

		gsap.set( this.root, { xPercent: -50, yPercent: -50 } );

		this.xTo = gsap.quickTo( this.root, 'x', { duration: 0.25, ease: 'power2.out' } );
		this.yTo = gsap.quickTo( this.root, 'y', { duration: 0.25, ease: 'power2.out' } );

		this.enableMouseTracking();
	}

	/*-------------------------------------------------------
	Core movement
	-------------------------------------------------------*/
	enableMouseTracking() {
		window.addEventListener( 'mousemove', this.onMove, { passive: true } );
		document.documentElement.addEventListener( 'mouseleave', this.onLeaveWindow );
	}

	onMove( e ) {
		this.xTo( e.clientX );
		this.yTo( e.clientY );

		if ( this.isVisible || this.showTimer ) {
			return;
		}

		// Show the cursor once, after it has been positioned.
		this.showTimer = setTimeout( () => {
			this.root.classList.add( 'is-active' );
			this.isVisible = true;
			this.showTimer = null;
		}, 250 );
	}

	onLeaveWindow() {
		// Hide the cursor when the pointer leaves the browser window.
		clearTimeout( this.showTimer );
		this.showTimer = null;
		this.isVisible = false;
		this.root.classList.remove( 'is-active' );
	}

	destroy() {
		window.removeEventListener( 'mousemove', this.onMove );
		document.documentElement.removeEventListener( 'mouseleave', this.onLeaveWindow );

		clearTimeout( this.showTimer );
		gsap.killTweensOf( this.root );
		gsap.set( this.root, { clearProps: 'all' } );

		this.setLabel();
		this.root.classList.remove( 'is-active', 'state--blurred' );
		this.isVisible = false;
	}

	/*-------------------------------------------------------
	Inner labels
	-------------------------------------------------------*/
	setLabel( content = null ) {
		this.root.querySelector( '.magic-cursor__label' )?.remove();
		if ( ! content ) {
			return;
		}

		const inner = document.createElement( 'div' );
		inner.className = 'magic-cursor__label';
		inner.textContent = content;
		this.root.appendChild( inner );
	}

	/*-------------------------------------------------------
	Animations (pulse, expand, etc.)
	-------------------------------------------------------*/
	expand( from = 0.1, to = 0.8 ) {
		gsap.fromTo( this.root, {
			scale: from,
		}, {
			scale: to,
			autoAlpha: 0.07,
			duration: 0.25,
			ease: gsap.defaults().ease,
			overwrite: 'auto',
		} );
	}

	pulse( from = 0.8, to = 0.6 ) {
		gsap.fromTo( this.root, {
			scale: from,
		}, {
			scale: to,
			duration: 0.05,
			yoyo: true,
			repeat: 1,
			ease: 'none',
			overwrite: 'auto',
		} );
	}

	hide( from = 0.1, to = 0.3 ) {
		gsap.fromTo( this.root, {
			scale: from,
		}, {
			scale: to,
			autoAlpha: 0,
			duration: 0.25,
			ease: gsap.defaults().ease,
			overwrite: 'auto',
		} );
	}

	thumbnail( from = 0.1, to = 1 ) {
		// Fall back to the source string if wp.i18n is not available.
		const label = window.wp?.i18n
			? wp.i18n.__( '[ Open ]', 'mroya-personal' )
			: '[ Open ]';

		this.setLabel( label );

		gsap.fromTo( this.root, {
			scale: from,
		}, {
			scale: to,
			backgroundColor: 'rgba(0, 0, 0, 0.3)',
			duration: 0.25,
			ease: gsap.defaults().ease,
			overwrite: 'auto',
		} );
	}

	reset() {
		this.setLabel();

		gsap.to( this.root, {
			scale: 0.1,
			backgroundColor: 'var(--wp--custom--color--cursor)',
			autoAlpha: 1,
			duration: 0.25,
			ease: gsap.defaults().ease,
			overwrite: 'auto',
		} );
	}

	/*-------------------------------------------------------
	State helpers
	-------------------------------------------------------*/
	addState( state ) {
		this.root.classList.add( `state--${ state }` );
	}

	removeState( state ) {
		this.root.classList.remove( `state--${ state }` );
	}
}
