import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../lib/api';
import { API_ENDPOINTS, APP_NAME } from '../config';
import { UserNavbar } from '../components/UserNavbar';
import { Footer } from '../components/Footer';
import { CityAutocomplete } from '../components/CityAutocomplete';
import { getTodayIST } from '../utils/currency';
import {
  FaBus,
  FaSearch,
  FaWifi,
  FaClock,
  FaDollarSign,
  FaShieldAlt,
  FaHeadset,
  FaExchangeAlt,
  FaCalendarAlt,
  FaArrowRight,
  FaChevronDown,
  FaQuestionCircle,
  FaMapMarkerAlt,
  FaCheckCircle,
  FaTimesCircle,
  FaRoute,
  FaTicketAlt,
  FaMobileAlt,
} from 'react-icons/fa';

interface PopularRoute {
  id: string;
  fromCity: string;
  toCity: string;
  label?: string | null;
  imageUrl?: string | null;
}

interface QuickRoute {
  id: string;
  busName: string;
  fromCity: string;
  toCity: string;
  fare?: number | null;
}

interface Faq {
  id: string;
  question: string;
  answer: string;
}

interface PublicOffer {
  id: string;
  code: string;
  description: string;
  discountType: 'PERCENTAGE' | 'FIXED_AMOUNT';
  discountValue: number;
  creatorRole: 'ADMIN' | 'SUPERADMIN';
  busServiceName?: string | null;
  minBookingAmount?: number | null;
  maxDiscount?: number | null;
  usageLimit?: number | null;
  usageCount?: number;
  validFrom: string;
  validUntil: string;
}

export function UserHome() {
  const navigate = useNavigate();
  const [user, setUser] = useState<any>(null);
  const [offers, setOffers] = useState<PublicOffer[]>([]);
  const [popularRoutes, setPopularRoutes] = useState<PopularRoute[]>([]);
  const [quickRoutes, setQuickRoutes] = useState<QuickRoute[]>([]);
  const [faqs, setFaqs] = useState<Faq[]>([]);
  const [openFaq, setOpenFaq] = useState<string | null>(null);
  const [cities, setCities] = useState<string[]>([]);
  const [cityQuery, setCityQuery] = useState('');
  const [citySearchResult, setCitySearchResult] = useState<{
    query: string;
    matches: string[];
  } | null>(null);
  const [citySearching, setCitySearching] = useState(false);
  const [searchForm, setSearchForm] = useState({
    startLocation: '',
    endLocation: '',
    date: '',
  });
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    fetchUserProfile();
    fetchOffers();
    fetchPopularRoutes();
    fetchQuickRoutes();
    fetchFaqs();
    fetchCities();
    fetchUnreadCount();
    
    // Load saved search data from localStorage
    const savedSearch = localStorage.getItem('lastSearch');
    if (savedSearch) {
      try {
        const parsed = JSON.parse(savedSearch);
        setSearchForm({
          startLocation: parsed.startLocation || '',
          endLocation: parsed.endLocation || '',
          date: parsed.date || '',
        });
      } catch (err) {
        console.error('Failed to load saved search');
      }
    }
  }, []);

  const fetchUserProfile = async () => {
    try {
      const response = await api.get(API_ENDPOINTS.USER_PROFILE);
      setUser(response.data.user);
    } catch (err) {
      console.error('Failed to fetch profile');
    }
  };

  const fetchOffers = async () => {
    try {
      // Fetch active offers from public endpoint
      const response = await api.get('/user/offers');
      setOffers(response.data.offers.slice(0, 3)); // Show top 3 offers
    } catch (err) {
      console.error('Failed to fetch offers');
    }
  };

  const fetchPopularRoutes = async () => {
    try {
      const response = await api.get('/user/popular-routes');
      setPopularRoutes(response.data.routes || []);
    } catch (err) {
      console.error('Failed to fetch popular routes');
    }
  };

  const fetchQuickRoutes = async () => {
    try {
      const response = await api.get('/user/quick-routes');
      setQuickRoutes(response.data.routes || []);
    } catch (err) {
      console.error('Failed to fetch quick routes');
    }
  };

  const fetchFaqs = async () => {
    try {
      const response = await api.get('/user/faqs');
      setFaqs(response.data.faqs || []);
    } catch (err) {
      console.error('Failed to fetch FAQs');
    }
  };

  const fetchCities = async () => {
    try {
      const response = await api.get('/user/cities');
      setCities(response.data.cities || []);
    } catch (err) {
      console.error('Failed to fetch cities');
    }
  };

  const handleCitySearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = cityQuery.trim();
    if (!q) {
      setCitySearchResult(null);
      return;
    }
    setCitySearching(true);
    try {
      const response = await api.get('/user/cities', { params: { search: q } });
      setCitySearchResult({ query: q, matches: response.data.cities || [] });
    } catch (err) {
      console.error('Failed to search cities');
      setCitySearchResult({ query: q, matches: [] });
    } finally {
      setCitySearching(false);
    }
  };

  const handleCityClick = (city: string) => {
    setSearchForm((prev) => ({ ...prev, startLocation: city }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Clicking a route (popular or quick) just fills the home search box's
  // From/To inputs and scrolls up to it — it does not navigate away.
  const handleRouteSelect = (fromCity: string, toCity: string) => {
    setSearchForm((prev) => ({
      ...prev,
      startLocation: fromCity,
      endLocation: toCity,
      date: prev.date || getTodayIST(),
    }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const fetchUnreadCount = async () => {
    try {
      const response = await api.get(API_ENDPOINTS.UNREAD_COUNT);
      setUnreadCount(response.data.unreadCount);
    } catch (err) {
      console.error('Failed to fetch notifications');
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchForm.startLocation && searchForm.endLocation && searchForm.date) {
      const token = localStorage.getItem('authToken');
      if (!token) {
        // Save search so user can resume after signing in
        localStorage.setItem('lastSearch', JSON.stringify(searchForm));
        navigate('/signin', { state: { message: 'Sign in to search buses and book tickets' } });
        return;
      }
      // Save to localStorage before navigating
      localStorage.setItem('lastSearch', JSON.stringify(searchForm));
      navigate('/search', { state: searchForm });
    }
  };

  const handleSwapCities = () => {
    setSearchForm({
      ...searchForm,
      startLocation: searchForm.endLocation,
      endLocation: searchForm.startLocation,
    });
  };

  // Get today's date in IST (UTC+5:30) as min date
  const minDate = getTodayIST();

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header/Navbar */}
      <UserNavbar user={user} unreadCount={unreadCount} currentPage="home" />

      {/* Hero Section with Search */}
      <div className="bg-gradient-to-r from-indigo-600 to-blue-500 text-white py-4 sm:py-8 lg:py-12">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8">
          <div className="text-center mb-4 sm:mb-8 lg:mb-12">
            <h1 className="text-xl sm:text-3xl lg:text-4xl xl:text-5xl font-bold mb-1 sm:mb-2 lg:mb-4">Welcome to {APP_NAME}</h1>
            <p className="text-sm sm:text-base lg:text-lg xl:text-xl text-indigo-100">
              Your Journey, Our Priority
            </p>
          </div>

          {/* Search Box */}
          <div className="max-w-4xl mx-auto bg-white rounded-xl sm:rounded-2xl shadow-2xl p-3 sm:p-4 lg:p-6 xl:p-8">
            <form onSubmit={handleSearch} className="space-y-3 sm:space-y-4 lg:space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1fr_auto_1fr_1fr] gap-3 sm:gap-4 sm:items-end">
                <div className="relative flex flex-col gap-3 sm:contents">
                  {/* From */}
                  <CityAutocomplete
                    value={searchForm.startLocation}
                    onChange={(value) =>
                      setSearchForm({
                        ...searchForm,
                        startLocation: value,
                      })
                    }
                    label="From"
                    placeholder="Enter city"
                    required
                  />

                  {/* Swap Button - Mobile */}
                  <div className="sm:hidden -my-2 flex justify-center">
                    <button
                      type="button"
                      onClick={handleSwapCities}
                      className="flex h-14 w-14 items-center justify-center rounded-full bg-indigo-500 text-white shadow-xl shadow-indigo-200 ring-4 ring-white transition-transform duration-150 hover:bg-indigo-600 active:scale-95"
                      title="Swap cities"
                      aria-label="Swap start and end locations"
                    >
                      <FaExchangeAlt className="text-xl" />
                    </button>
                  </div>

                  {/* Swap Button - Tablet/Desktop */}
                  <div className="hidden sm:flex sm:pb-1 justify-center items-center lg:block">
                    <button
                      type="button"
                      onClick={handleSwapCities}
                      className="p-2 sm:p-2.5 lg:p-3 bg-indigo-100 text-indigo-600 rounded-full hover:bg-indigo-200 transition-colors"
                      title="Swap cities"
                      aria-label="Swap start and end locations"
                    >
                      <FaExchangeAlt className="text-base sm:text-lg lg:text-xl" />
                    </button>
                  </div>

                  {/* To */}
                  <CityAutocomplete
                    value={searchForm.endLocation}
                    onChange={(value) =>
                      setSearchForm({
                        ...searchForm,
                        endLocation: value,
                      })
                    }
                    label="To"
                    placeholder="Enter city"
                    required
                  />
                </div>

                {/* Date */}
                <div className="sm:col-span-2 lg:col-span-1">
                  <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1 sm:mb-2">
                    Journey Date
                  </label>
                  <div className="relative">
                    <FaCalendarAlt className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 z-10 pointer-events-none" />
                    <input
                      type="date"
                      value={searchForm.date}
                      onChange={(e) => setSearchForm({ ...searchForm, date: e.target.value })}
                      min={minDate}
                      required
                      className="w-full pl-10 pr-3 py-2.5 sm:py-2.5 lg:py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-gray-900 text-sm sm:text-base"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-indigo-600 text-white py-2.5 sm:py-3 lg:py-4 rounded-lg font-semibold text-sm sm:text-base lg:text-lg hover:bg-indigo-700 transition-colors flex items-center justify-center gap-2"
              >
                <FaSearch className="text-sm sm:text-base" />
                Search Buses
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Popular Routes Section */}
      {popularRoutes.length > 0 && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
          <div className="text-center mb-8">
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">Popular Routes</h2>
            <p className="text-gray-500 mt-2 text-sm sm:text-base">
              Tap a route to fill the search box above
            </p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {popularRoutes.map((route) => (
              <button
                key={route.id}
                onClick={() => handleRouteSelect(route.fromCity, route.toCity)}
                className="group relative overflow-hidden rounded-2xl shadow-md hover:shadow-xl transition-all text-left h-36 sm:h-44 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {/* Background */}
                {route.imageUrl ? (
                  <img
                    src={route.imageUrl}
                    alt={`${route.fromCity} to ${route.toCity}`}
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
                  />
                ) : (
                  <div className="absolute inset-0 bg-gradient-to-br from-indigo-500 via-blue-500 to-cyan-500 transition-transform duration-300 group-hover:scale-110" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />

                {/* Content */}
                <div className="relative z-10 flex h-full flex-col justify-end p-4 text-white">
                  {route.label && (
                    <span className="mb-1 inline-block w-fit rounded-full bg-white/25 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide backdrop-blur-sm">
                      {route.label}
                    </span>
                  )}
                  <div className="flex items-center gap-2 text-base sm:text-lg font-bold drop-shadow">
                    <span className="truncate">{route.fromCity}</span>
                    <FaArrowRight className="shrink-0 text-xs sm:text-sm opacity-90" />
                    <span className="truncate">{route.toCity}</span>
                  </div>
                  <span className="mt-1 text-xs text-indigo-100 opacity-0 transition-opacity group-hover:opacity-100">
                    Use this route →
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Offers Section */}
      {offers.length > 0 && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <h2 className="text-3xl font-bold text-gray-900 mb-8 text-center">
            Special Offers & Coupons
          </h2>
          <div className="grid md:grid-cols-3 gap-6">
            {offers.map((offer) => {
              const usesLeft =
                offer.usageLimit !== null && offer.usageLimit !== undefined
                  ? Math.max(offer.usageLimit - (offer.usageCount || 0), 0)
                  : null;

              return (
              <div
                key={offer.id}
                className="bg-gradient-to-br from-yellow-400 to-orange-500 rounded-xl p-6 text-white shadow-lg hover:shadow-xl transition-shadow"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="bg-white text-orange-500 px-3 py-1 rounded-full text-sm font-bold">
                    {offer.code}
                  </div>
                  <div className="text-2xl font-bold">
                    {offer.discountType === 'PERCENTAGE'
                      ? `${offer.discountValue}% OFF`
                      : `₹${offer.discountValue} OFF`}
                  </div>
                </div>
                <p className="text-lg font-semibold mb-2">{offer.description}</p>
                
                {/* Show applicability */}
                <div className="mb-2">
                  {offer.creatorRole === 'SUPERADMIN' ? (
                    <p className="text-sm font-medium bg-white/20 rounded px-2 py-1 inline-block">
                      🌐 Offer available for every bus
                    </p>
                  ) : offer.creatorRole === 'ADMIN' && offer.busServiceName ? (
                    <p className="text-sm font-medium bg-white/20 rounded px-2 py-1 inline-block">
                      🚌 Offer from {offer.busServiceName}
                    </p>
                  ) : null}
                </div>

                {/* Min/Max limits */}
                <div className="space-y-1 text-sm opacity-90">
                  <p>
                    📅 Valid: {new Date(offer.validFrom).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })} –{' '}
                    {new Date(offer.validUntil).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </p>
                  {offer.minBookingAmount ? (
                    <p>💰 Minimum booking: ₹{offer.minBookingAmount}</p>
                  ) : (
                    <p>💰 No minimum booking required</p>
                  )}
                  {offer.maxDiscount && (
                    <p>🎯 Maximum savings: ₹{offer.maxDiscount}</p>
                  )}
                  {usesLeft !== null && (
                    <p>⏳ Uses left: {usesLeft}</p>
                  )}
                </div>
              </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Why Choose Us Section */}
      <div className="bg-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-4xl font-bold text-gray-900 mb-12 text-center">
            Why Choose {APP_NAME}?
          </h2>

          <div className="grid md:grid-cols-3 gap-8">
            {/* Feature 1 */}
            <div className="text-center p-6">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-indigo-100 rounded-full mb-4">
                <FaDollarSign className="text-3xl text-indigo-600" />
              </div>
              <h3 className="text-xl font-semibold mb-3">Best Prices</h3>
              <p className="text-gray-600">
                Get the most competitive fares with exclusive discounts and offers
              </p>
            </div>

            {/* Feature 2 */}
            <div className="text-center p-6">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 rounded-full mb-4">
                <FaShieldAlt className="text-3xl text-green-600" />
              </div>
              <h3 className="text-xl font-semibold mb-3">Safe & Secure</h3>
              <p className="text-gray-600">
                Your safety is our priority. Travel with verified operators only
              </p>
            </div>

            {/* Feature 3 */}
            <div className="text-center p-6">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 rounded-full mb-4">
                <FaClock className="text-3xl text-blue-600" />
              </div>
              <h3 className="text-xl font-semibold mb-3">Easy Booking</h3>
              <p className="text-gray-600">
                Book your tickets in just a few clicks. Quick and hassle-free
              </p>
            </div>

            {/* Feature 4 */}
            <div className="text-center p-6">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-purple-100 rounded-full mb-4">
                <FaWifi className="text-3xl text-purple-600" />
              </div>
              <h3 className="text-xl font-semibold mb-3">Premium Amenities</h3>
              <p className="text-gray-600">
                WiFi, charging ports, AC buses, and more comfort features
              </p>
            </div>

            {/* Feature 5 */}
            <div className="text-center p-6">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-red-100 rounded-full mb-4">
                <FaHeadset className="text-3xl text-red-600" />
              </div>
              <h3 className="text-xl font-semibold mb-3">24/7 Support</h3>
              <p className="text-gray-600">
                Our customer support team is always here to help you
              </p>
            </div>

            {/* Feature 6 */}
            <div className="text-center p-6">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-yellow-100 rounded-full mb-4">
                <FaBus className="text-3xl text-yellow-600" />
              </div>
              <h3 className="text-xl font-semibold mb-3">Wide Network</h3>
              <p className="text-gray-600">
                Connecting cities across the country with reliable service
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* About Section */}
      <div className="bg-gradient-to-b from-white via-blue-50/60 to-white py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Heading */}
          <div className="text-center mb-10">
            <span className="inline-block rounded-full bg-blue-100 px-4 py-1.5 text-xs font-semibold uppercase tracking-wide text-blue-700">
              About Us
            </span>
            <h2 className="mt-3 text-3xl sm:text-4xl font-bold text-gray-900">
              About {APP_NAME}
            </h2>
          </div>

          {/* Story — full width, centered */}
          <div className="mx-auto max-w-3xl space-y-4 text-center text-gray-600 leading-relaxed">
            <p>
              <span className="font-semibold text-indigo-600">{APP_NAME}</span> is
              Nepal's leading online bus ticket booking platform, connecting travellers
              with reliable bus operators across the country. We make it easy to book
              bus tickets for your journey — whether you're travelling from Kathmandu to
              Pokhara, Biratnagar, or any other destination in Nepal.
            </p>
            <p>
              Our mission is to provide a seamless, safe, and convenient bus booking
              experience for every Nepali traveller. With {APP_NAME}, you can search
              for buses, compare prices, pick your preferred seats, and confirm tickets
              in just a few clicks.
            </p>
            <p>
              Whether you're planning a trip to the beautiful lakes of Pokhara, the
              cultural heritage of Lumbini, or the bustling markets of Biratnagar,
              {' '}{APP_NAME} has you covered. Book your bus tickets today and
              experience hassle-free travel across Nepal.
            </p>
          </div>

          {/* Why book with us — feature grid below */}
          <h3 className="mt-12 mb-6 text-center text-lg font-bold text-gray-900">
            Why Book with {APP_NAME}?
          </h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              { icon: FaShieldAlt, text: 'Wide network of verified bus operators across Nepal' },
              { icon: FaTicketAlt, text: 'Real-time seat availability and instant booking confirmation' },
              { icon: FaDollarSign, text: 'Secure payments with multiple gateways (eSewa, Razorpay)' },
              { icon: FaHeadset, text: '24/7 customer support for all your travel needs' },
              { icon: FaExchangeAlt, text: 'Easy cancellation and transparent refund policies' },
              { icon: FaMobileAlt, text: 'Mobile-friendly platform for booking on the go' },
            ].map(({ icon: Icon, text }) => (
              <div
                key={text}
                className="flex items-start gap-3 rounded-2xl border border-blue-100 bg-white p-5 shadow-sm transition-all hover:border-blue-300 hover:shadow-md"
              >
                <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-600">
                  <Icon />
                </span>
                <span className="text-sm text-gray-700">{text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* FAQ Section */}
      {faqs.length > 0 && (
        <div className="bg-gray-50 py-16">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-10">
              <div className="inline-flex items-center justify-center w-14 h-14 bg-indigo-100 rounded-full mb-3">
                <FaQuestionCircle className="text-2xl text-indigo-600" />
              </div>
              <h2 className="text-3xl font-bold text-gray-900">Frequently Asked Questions</h2>
            </div>
            <div className="space-y-3">
              {faqs.map((faq) => {
                const isOpen = openFaq === faq.id;
                return (
                  <div
                    key={faq.id}
                    className="bg-white rounded-xl border border-gray-200 overflow-hidden"
                  >
                    <button
                      onClick={() => setOpenFaq(isOpen ? null : faq.id)}
                      className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left"
                    >
                      <span className="font-semibold text-gray-900">{faq.question}</span>
                      <FaChevronDown
                        className={`shrink-0 text-gray-400 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-4 text-gray-600 whitespace-pre-line">
                        {faq.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Quick Routes & Fares Section (live from real buses) */}
      {quickRoutes.length > 0 && (
        <div className="bg-gradient-to-b from-blue-50 to-white py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-10">
              <div className="inline-flex items-center justify-center w-14 h-14 bg-blue-100 rounded-full mb-3">
                <FaRoute className="text-2xl text-blue-600" />
              </div>
              <h2 className="text-3xl font-bold text-gray-900">Quick Routes</h2>
              <p className="text-gray-500 mt-2 text-sm sm:text-base">
                Real routes from our buses — tap one to fill the search box above
              </p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {quickRoutes.map((r) => (
                <button
                  key={r.id}
                  onClick={() => handleRouteSelect(r.fromCity, r.toCity)}
                  className="group flex flex-col rounded-2xl border border-blue-100 bg-white p-5 text-left shadow-sm transition-all hover:-translate-y-1 hover:border-blue-300 hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {/* From → To */}
                  <div className="flex items-center gap-2 text-base sm:text-lg font-bold text-gray-900">
                    <span className="truncate">{r.fromCity}</span>
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600 transition-colors group-hover:bg-blue-600 group-hover:text-white">
                      <FaArrowRight className="text-xs" />
                    </span>
                    <span className="truncate">{r.toCity}</span>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-dashed border-gray-200 pt-4">
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-gray-500">
                      <FaBus className="text-[11px] text-blue-500" />
                      {r.busName}
                    </span>
                    <span className="flex items-center gap-1 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-600 transition-colors group-hover:bg-blue-600 group-hover:text-white">
                      <FaTicketAlt className="text-[10px]" />
                      Use route
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Cities We Operate In Section */}
      {cities.length > 0 && (
        <div className="bg-gradient-to-b from-white to-indigo-50 py-16">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-8">
              <div className="inline-flex items-center justify-center w-14 h-14 bg-indigo-100 rounded-full mb-3">
                <FaMapMarkerAlt className="text-2xl text-indigo-600" />
              </div>
              <h2 className="text-3xl font-bold text-gray-900">
                Where {APP_NAME} Operates
              </h2>
              <p className="text-gray-500 mt-2 text-sm sm:text-base">
                We connect travellers across these cities — and many more.
              </p>
            </div>

            {/* City search */}
            <form
              onSubmit={handleCitySearch}
              className="max-w-xl mx-auto mb-8 flex gap-2"
            >
              <div className="relative flex-1">
                <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={cityQuery}
                  onChange={(e) => {
                    setCityQuery(e.target.value);
                    if (!e.target.value.trim()) setCitySearchResult(null);
                  }}
                  placeholder="Check if we operate in your city..."
                  className="w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-gray-900 text-sm sm:text-base bg-white"
                />
              </div>
              <button
                type="submit"
                disabled={citySearching}
                className="px-5 py-3 bg-indigo-600 text-white rounded-lg font-semibold text-sm sm:text-base hover:bg-indigo-700 transition-colors disabled:opacity-60"
              >
                {citySearching ? 'Checking...' : 'Check'}
              </button>
            </form>

            {/* Search result */}
            {citySearchResult && (
              <div className="max-w-xl mx-auto mb-8">
                {citySearchResult.matches.length > 0 ? (
                  <div className="bg-green-50 border border-green-200 rounded-xl p-4">
                    <div className="flex items-center gap-2 text-green-700 font-semibold mb-2">
                      <FaCheckCircle />
                      <span>
                        Yes! We operate in {citySearchResult.matches.length}{' '}
                        matching {citySearchResult.matches.length === 1 ? 'city' : 'cities'}.
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {citySearchResult.matches.map((city) => (
                        <button
                          key={city}
                          onClick={() => handleCityClick(city)}
                          className="px-3 py-1.5 bg-white border border-green-300 text-green-700 rounded-full text-sm hover:bg-green-100 transition-colors"
                        >
                          {city}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-2 text-amber-700">
                    <FaTimesCircle className="mt-0.5 shrink-0" />
                    <span className="text-sm">
                      We don't operate in "{citySearchResult.query}" yet — but we're
                      expanding fast. Try a nearby city!
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* City chips */}
            <div className="flex flex-wrap justify-center gap-2 sm:gap-3">
              {cities.map((city) => (
                <button
                  key={city}
                  onClick={() => handleCityClick(city)}
                  className="group flex items-center gap-1.5 px-4 py-2 bg-white border border-gray-200 rounded-full text-sm font-medium text-gray-700 shadow-sm hover:border-indigo-400 hover:text-indigo-600 hover:shadow-md transition-all"
                >
                  <FaMapMarkerAlt className="text-xs text-indigo-400 group-hover:text-indigo-600" />
                  {city}
                </button>
              ))}
              <span className="flex items-center px-4 py-2 text-sm font-semibold text-indigo-600">
                …and many more
              </span>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
