import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import requestJson from '../../redux/requestJson';

function createProfileForm(user = {}) {
  return {
    name: user.name || '',
    username: user.username || '',
    phone: user.phone || '',
    country: user.country || '',
    language: user.language || '',
    bio: user.bio || '',
    company: user.company || '',
    address: user.address || '',
    city: user.city || '',
    state: user.state || '',
    postalCode: user.postalCode || '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  };
}

export const fetchBuyerDashboard = createAsyncThunk('buyer/fetchDashboard', async () => {
  const [orders, favorites, profile] = await Promise.all([
    requestJson('/api/orders?downloads=1'),
    requestJson('/api/favorites'),
    requestJson('/api/auth/me'),
  ]);
  return { downloads: orders.data, favorites: favorites.data, profile: profile.user };
});

export const fetchBuyerDownloads = createAsyncThunk('buyer/fetchDownloads', async () => {
  const result = await requestJson('/api/orders?downloads=1');
  return result.data;
});

export const fetchBuyerFavorites = createAsyncThunk('buyer/fetchFavorites', async () => {
  const result = await requestJson('/api/favorites');
  return result.data;
});

export const fetchBuyerMarketplace = createAsyncThunk('buyer/fetchMarketplace', async () => {
  const [products, favorites] = await Promise.all([
    requestJson('/api/products'),
    requestJson('/api/favorites'),
  ]);
  return { products: products.data, favorites: favorites.data };
});

export const fetchBuyerPurchases = createAsyncThunk('buyer/fetchPurchases', async () => {
  const [orders, reviews] = await Promise.all([
    requestJson('/api/orders'),
    requestJson('/api/reviews?scope=mine'),
  ]);
  return { orders: orders.data, reviews: reviews.data };
});

export const fetchBuyerProfile = createAsyncThunk('buyer/fetchProfile', async () => {
  const result = await requestJson('/api/auth/me');
  if (!result.user) throw new Error('Sign in with a buyer account to view this profile.');
  return result.user;
});

export const toggleBuyerFavorite = createAsyncThunk(
  'buyer/toggleFavorite',
  async (product, { getState }) => {
    const removing = getState().buyer.favorites.some((favorite) => favorite.id === product.id);
    await requestJson('/api/favorites', {
      method: removing ? 'DELETE' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId: product.id }),
    });
    return { product, removing };
  },
);

export const removeBuyerFavorite = createAsyncThunk('buyer/removeFavorite', async (productId) => {
  await requestJson('/api/favorites', {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ productId }),
  });
  return productId;
});

export const submitBuyerReview = createAsyncThunk(
  'buyer/submitReview',
  async ({ orderId, rating, text }) => {
    const result = await requestJson('/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId, rating: Number(rating), text }),
    });
    return result.data;
  },
);

export const saveBuyerProfile = createAsyncThunk(
  'buyer/saveProfile',
  async ({ section, fields }) => {
    const security = section === 'security';
    const profileFields = section === 'billing'
      ? {
        company: fields.company,
        address: fields.address,
        city: fields.city,
        state: fields.state,
        postalCode: fields.postalCode,
        country: fields.country,
      }
      : {
        name: fields.name,
        username: fields.username,
        phone: fields.phone,
        country: fields.country,
        language: fields.language,
        bio: fields.bio,
      };
    const result = await requestJson(security ? '/api/auth/password' : '/api/users/me', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(security
        ? { currentPassword: fields.currentPassword, newPassword: fields.newPassword }
        : profileFields),
    });
    return { section, user: result.user || null };
  },
);

const initialState = {
  downloads: [],
  orders: [],
  reviews: [],
  favorites: [],
  products: [],
  cartProductIds: [],
  cartHydrated: false,
  cartError: '',
  profile: null,
  dashboardStatus: 'idle',
  dashboardError: '',
  downloadsStatus: 'idle',
  downloadsError: '',
  favoritesStatus: 'idle',
  favoritesError: '',
  marketplaceStatus: 'idle',
  marketplaceError: '',
  purchasesStatus: 'idle',
  purchasesError: '',
  profileStatus: 'idle',
  profileError: '',
  profileSaving: false,
  profileSaved: false,
  profileForm: createProfileForm(),
  activeProfileTab: 'profile',
  marketplaceUi: {
    query: '',
    category: 'All products',
    price: 'Any price',
    sort: 'Popular',
    videoPreview: null,
  },
  listFilters: {
    downloads: { query: '', filter: 'All files' },
    favorites: { query: '', filter: 'All categories' },
    purchases: { query: '', filter: 'All purchases' },
  },
  reviewUi: {
    editingOrderId: null,
    rating: '5',
    text: '',
    saving: false,
  },
};

const buyerSlice = createSlice({
  name: 'buyer',
  initialState,
  reducers: {
    setBuyerCart(state, action) {
      state.cartProductIds = [...new Set(action.payload)];
      state.cartHydrated = true;
      state.cartError = '';
    },
    setBuyerCartError(state, action) {
      state.cartHydrated = true;
      state.cartError = action.payload;
    },
    setMarketplaceField(state, action) {
      const { field, value } = action.payload;
      state.marketplaceUi[field] = value;
    },
    setListFilterField(state, action) {
      const { list, field, value } = action.payload;
      state.listFilters[list][field] = value;
    },
    setProfileField(state, action) {
      const { field, value } = action.payload;
      state.profileForm[field] = value;
    },
    setBuyerProfileImage(state, action) {
      if (state.profile) state.profile.profileImage = action.payload;
    },
    setActiveProfileTab(state, action) {
      state.activeProfileTab = action.payload;
      state.profileError = '';
    },
    setProfileError(state, action) {
      state.profileError = action.payload;
    },
    clearProfileError(state) {
      state.profileError = '';
    },
    clearProfileSaved(state) {
      state.profileSaved = false;
    },
    openBuyerReview(state, action) {
      const review = state.reviews.find((item) => item.orderId === action.payload.orderId);
      state.reviewUi.editingOrderId = action.payload.orderId;
      state.reviewUi.rating = String(review?.rating || 5);
      state.reviewUi.text = review?.text || '';
      state.purchasesError = '';
    },
    closeBuyerReview(state) {
      state.reviewUi.editingOrderId = null;
    },
    setBuyerReviewField(state, action) {
      const { field, value } = action.payload;
      state.reviewUi[field] = value;
    },
  },
  extraReducers(builder) {
    builder
      .addCase(fetchBuyerDashboard.pending, (state) => {
        state.dashboardStatus = 'loading';
        state.dashboardError = '';
      })
      .addCase(fetchBuyerDashboard.fulfilled, (state, action) => {
        state.dashboardStatus = 'succeeded';
        state.downloads = action.payload.downloads;
        state.favorites = action.payload.favorites;
        state.profile = action.payload.profile;
      })
      .addCase(fetchBuyerDashboard.rejected, (state, action) => {
        state.dashboardStatus = 'failed';
        state.dashboardError = action.error.message || 'Unable to load buyer dashboard.';
      })
      .addCase(fetchBuyerDownloads.pending, (state) => {
        state.downloadsStatus = 'loading';
        state.downloadsError = '';
      })
      .addCase(fetchBuyerDownloads.fulfilled, (state, action) => {
        state.downloadsStatus = 'succeeded';
        state.downloads = action.payload;
      })
      .addCase(fetchBuyerDownloads.rejected, (state, action) => {
        state.downloadsStatus = 'failed';
        state.downloadsError = action.error.message || 'Unable to load downloads.';
      })
      .addCase(fetchBuyerFavorites.pending, (state) => {
        state.favoritesStatus = 'loading';
        state.favoritesError = '';
      })
      .addCase(fetchBuyerFavorites.fulfilled, (state, action) => {
        state.favoritesStatus = 'succeeded';
        state.favorites = action.payload;
      })
      .addCase(fetchBuyerFavorites.rejected, (state, action) => {
        state.favoritesStatus = 'failed';
        state.favoritesError = action.error.message || 'Unable to load favorites.';
      })
      .addCase(fetchBuyerMarketplace.pending, (state) => {
        state.marketplaceStatus = 'loading';
        state.marketplaceError = '';
      })
      .addCase(fetchBuyerMarketplace.fulfilled, (state, action) => {
        state.marketplaceStatus = 'succeeded';
        state.products = action.payload.products;
        state.favorites = action.payload.favorites;
      })
      .addCase(fetchBuyerMarketplace.rejected, (state, action) => {
        state.marketplaceStatus = 'failed';
        state.marketplaceError = action.error.message || 'Unable to load marketplace.';
      })
      .addCase(fetchBuyerPurchases.pending, (state) => {
        state.purchasesStatus = 'loading';
        state.purchasesError = '';
      })
      .addCase(fetchBuyerPurchases.fulfilled, (state, action) => {
        state.purchasesStatus = 'succeeded';
        state.orders = action.payload.orders;
        state.reviews = action.payload.reviews;
      })
      .addCase(fetchBuyerPurchases.rejected, (state, action) => {
        state.purchasesStatus = 'failed';
        state.purchasesError = action.error.message || 'Unable to load purchases.';
      })
      .addCase(fetchBuyerProfile.pending, (state) => {
        state.profileStatus = 'loading';
        state.profileError = '';
      })
      .addCase(fetchBuyerProfile.fulfilled, (state, action) => {
        state.profileStatus = 'succeeded';
        state.profile = action.payload;
        state.profileForm = createProfileForm(action.payload);
      })
      .addCase(fetchBuyerProfile.rejected, (state, action) => {
        state.profileStatus = 'failed';
        state.profileError = action.error.message || 'Unable to load profile.';
      })
      .addCase(toggleBuyerFavorite.pending, (state) => {
        state.favoritesError = '';
      })
      .addCase(toggleBuyerFavorite.fulfilled, (state, action) => {
        const { product, removing } = action.payload;
        state.favorites = removing
          ? state.favorites.filter((favorite) => favorite.id !== product.id)
          : [...state.favorites, product];
      })
      .addCase(toggleBuyerFavorite.rejected, (state, action) => {
        state.favoritesError = action.error.message || 'Unable to update favorites.';
      })
      .addCase(removeBuyerFavorite.fulfilled, (state, action) => {
        state.favorites = state.favorites.filter((favorite) => favorite.id !== action.payload);
      })
      .addCase(removeBuyerFavorite.rejected, (state, action) => {
        state.favoritesError = action.error.message || 'Unable to remove favorite.';
      })
      .addCase(submitBuyerReview.pending, (state) => {
        state.reviewUi.saving = true;
        state.purchasesError = '';
      })
      .addCase(submitBuyerReview.fulfilled, (state, action) => {
        state.reviewUi.saving = false;
        state.reviewUi.editingOrderId = null;
        state.reviews = [
          action.payload,
          ...state.reviews.filter((review) => review.orderId !== action.payload.orderId),
        ];
      })
      .addCase(submitBuyerReview.rejected, (state, action) => {
        state.reviewUi.saving = false;
        state.purchasesError = action.error.message || 'Unable to save review.';
      })
      .addCase(saveBuyerProfile.pending, (state) => {
        state.profileSaving = true;
        state.profileError = '';
        state.profileSaved = false;
      })
      .addCase(saveBuyerProfile.fulfilled, (state, action) => {
        state.profileSaving = false;
        state.profileSaved = true;
        if (action.payload.user) {
          state.profile = action.payload.user;
          state.profileForm = createProfileForm(action.payload.user);
        } else {
          state.profileForm.currentPassword = '';
          state.profileForm.newPassword = '';
          state.profileForm.confirmPassword = '';
        }
      })
      .addCase(saveBuyerProfile.rejected, (state, action) => {
        state.profileSaving = false;
        state.profileError = action.error.message || 'Unable to save changes.';
      });
  },
});

export const {
  clearProfileError,
  clearProfileSaved,
  closeBuyerReview,
  openBuyerReview,
  setActiveProfileTab,
  setBuyerCart,
  setBuyerCartError,
  setBuyerProfileImage,
  setBuyerReviewField,
  setListFilterField,
  setMarketplaceField,
  setProfileError,
  setProfileField,
} = buyerSlice.actions;

export default buyerSlice.reducer;
