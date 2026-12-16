import type {MetadataRoute} from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Udayan Cinema', short_name: 'Udayan', description: 'Movies and showtimes at Udayan Cinema, Sheoraphuli and Tarakeswar.',
    start_url: '/', display: 'standalone', background_color: '#ffffff', theme_color: '#E3122D', lang: 'en-IN',
    icons: [{src: '/images/udayancinema-logo.png', sizes: 'any', type: 'image/png'}],
  };
}
