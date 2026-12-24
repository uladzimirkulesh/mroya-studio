import * as Animate from './animations/index';

const root = document.documentElement;

// Reveal animations; these depend on the "has-animations" class.
const animations = [
	Animate.initMagicCursor,
	Animate.headerAnimations,
	Animate.footerAnimations,
	Animate.error404Animations,
	Animate.initGallery,
	Animate.pageArchive,
	Animate.pageContact,
	Animate.pageSingular,
	Animate.projectDescription,
	Animate.scrambleLinks,
	Animate.sectionAbout,
	Animate.sectionAwards,
	Animate.sectionClients,
	Animate.sectionContact,
	Animate.sectionCover,
	Animate.sectionHero,
	Animate.sectionHero2,
	Animate.sectionKeepReading,
	Animate.sectionMission,
	Animate.sectionServices,
	Animate.sectionRecentProjects,
	Animate.sectionRelatedProjects,
	Animate.sectionTeam,
	Animate.sectionTestimonials,
];

// Run each init in isolation, so one failure does not stop the rest.
function run( fns ) {
	fns.forEach( ( fn ) => {
		try {
			fn();
		} catch ( error ) {
			console.error( error );

			// A failed init must not leave content hidden.
			root.classList.remove( 'has-animations' );
		}
	} );
}

function init() {
	// No class means no hidden start states.
	if ( ! root.classList.contains( 'has-animations' ) ) {
		return;
	}

	run( animations );
}

// Wait for fonts (text line splitting depends on them), but not forever.
function whenFontsReady() {
	if ( ! document.fonts?.ready ) {
		return Promise.resolve();
	}

	return Promise.race( [
		document.fonts.ready,
		new Promise( ( resolve ) => setTimeout( resolve, 1000 ) ),
	] );
}

function animate() {
	whenFontsReady().then( init );
}

/*-------------------------------------------------------
Start on DOM ready
-------------------------------------------------------*/
if ( document.readyState === 'loading' ) {
	document.addEventListener( 'DOMContentLoaded', animate );
} else {
	animate();
}

// Images change the layout, so recalculate the scroll positions once loaded.
window.addEventListener( 'load', () => {
	if ( window.ScrollTrigger ) {
		ScrollTrigger.refresh();
	}
} );
