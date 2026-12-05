import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import requestJson from '../../redux/requestJson';
import { MAX_PRODUCT_GALLERY_IMAGES } from '../../product-gallery';

function createProfileForm(user = {}) {
  return {
    name: user.name || '',
    displayName: user.displayName || '',
    storeCategory: user.storeCategory || '',
    phone: user.phone || '',
    country: user.country || '',
    website: user.website || '',
    username: user.username || '',
    bio: user.bio || '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  };
}

function createProductEditForm(product) {
  return {
    title: product.title || '',
    category: product.category || '',
    price: String(product.price ?? ''),
    status: product.status || 'Draft',
    description: product.description || '',
    badge: product.badge || '',
    demoUrl: product.demoUrl || '',
    sourceFile: product.sourceFile || '',
    readmeFile: product.readmeFile || '',
    productImage: product.productImage || '',
    demoVideo: product.demoVideo || '',
    version: product.version || '1.0.0',
    fileSize: product.fileSize || '',
    tech: (product.tech || []).join('\n'),
    features: (product.features || []).join('\n'),
    includes: (product.includes || []).join('\n'),
  };
}

function parseLines(value) {
  return String(value || '').split('\n').map((item) => item.trim()).filter(Boolean);
}

function createUploadStates() {
  return {
    sourceFile: { uploading: false, error: '', uploadedFile: '', previewUrl: '' },
    readmeFile: { uploading: false, error: '', uploadedFile: '', previewUrl: '' },
    appFile: { uploading: false, error: '', uploadedFile: '', previewUrl: '' },
    productImage: { uploading: false, error: '', uploadedFile: '', previewUrl: '' },
    galleryImages: { uploading: false, error: '', uploadedFile: '', previewUrl: '' },
    demoVideo: { uploading: false, error: '', uploadedFile: '', previewUrl: '' },
  };
}

export const fetchSellerDashboard = createAsyncThunk('seller/fetchDashboard', async () => {
  const [products, orders, profile, overview] = await Promise.all([
    requestJson('/api/products?mine=1'),
    requestJson('/api/orders'),
    requestJson('/api/auth/me'),
    requestJson('/api/seller/overview'),
  ]);
  return {
    products: products.data,
    orders: orders.data,
    profile: profile.user,
    overview: overview.data,
  };
});

export const fetchSellerOrders = createAsyncThunk('seller/fetchOrders', async () => {
  const result = await requestJson('/api/orders');
  return result.data;
});

export const fetchSellerOverview = createAsyncThunk('seller/fetchOverview', async () => {
  const result = await requestJson('/api/seller/overview');
  return result.data;
});

export const fetchSellerProducts = createAsyncThunk('seller/fetchProducts', async () => {
  const result = await requestJson('/api/products?mine=1');
  return result.data;
});

export const fetchSellerProfile = createAsyncThunk('seller/fetchProfile', async () => {
  const result = await requestJson('/api/auth/me');
  if (!result.user) throw new Error('Sign in with a seller account to view this profile.');
  return result.user;
});

export const fetchSellerReviews = createAsyncThunk('seller/fetchReviews', async () => {
  const result = await requestJson('/api/reviews?scope=seller');
  return result.data;
});

export const createSellerProduct = createAsyncThunk(
  'seller/createProduct',
  async ({ form, assets, status }) => {
    const product = {
      title: form.title.trim(),
      description: form.description.trim(),
      category: form.category,
      price: Number(form.price) || 0,
      demoUrl: form.demoUrl.trim(),
      sourceFile: assets.sourceFile?.url || '',
      readmeFile: assets.readmeFile?.url || '',
      appFile: form.category === 'Mobile app' ? assets.appFile?.url || '' : '',
      appFileName: form.category === 'Mobile app' ? assets.appFile?.name || '' : '',
      productImage: assets.galleryImages?.[0]?.url || assets.productImage?.url || '',
      galleryImages: assets.galleryImages?.map((image) => image.url) || (assets.productImage?.url ? [assets.productImage.url] : []),
      demoVideo: assets.demoVideo?.url || '',
      sales: 0,
      rating: 0,
      status,
      badge: status === 'Review' ? 'New' : '',
      seller: 'Pixelcraft Studio',
      version: '1.0.0',
      fileSize: assets.sourceFile ? `${(assets.sourceFile.bytes / (1024 * 1024)).toFixed(1)} MB` : '',
      tech: [],
      features: [],
      includes: [],
      previewImages: [],
    };
    const result = await requestJson('/api/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(product),
    });
    return result.data;
  },
);

export const updateSellerProduct = createAsyncThunk(
  'seller/updateProduct',
  async ({ id, form }) => {
    const updatedProduct = {
      ...form,
      price: Number(form.price),
      tech: parseLines(form.tech),
      features: parseLines(form.features),
      includes: parseLines(form.includes),
    };
    const result = await requestJson(`/api/products/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updatedProduct),
    });
    return { id, product: result.data };
  },
);

export const deleteSellerProduct = createAsyncThunk('seller/deleteProduct', async (product) => {
  await requestJson(`/api/products/${product.id}`, { method: 'DELETE' });
  return product;
});

export const saveSellerProfile = createAsyncThunk(
  'seller/saveProfile',
  async ({ section, fields }) => {
    const security = section === 'security';
    const profileFields = section === 'store'
      ? { displayName: fields.displayName, storeCategory: fields.storeCategory, bio: fields.bio }
      : {
        name: fields.name,
        displayName: fields.displayName,
        phone: fields.phone,
        country: fields.country,
        website: fields.website,
        username: fields.username,
        bio: fields.bio,
      };
    const result = await requestJson(security ? '/api/auth/password' : '/api/users/me', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(security
        ? { currentPassword: fields.currentPassword, newPassword: fields.newPassword }
        : profileFields),
    });
    return { user: result.user || null };
  },
);

export const updateSellerReview = createAsyncThunk(
  'seller/updateReview',
  async ({ reviewId, changes, successMessage }) => {
    const result = await requestJson(`/api/reviews/${reviewId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(changes),
    });
    return { reviewId, review: result.data, successMessage };
  },
);

const initialState = {
  products: [],
  orders: [],
  overview: null,
  profile: null,
  reviews: [],
  dashboardStatus: 'idle',
  dashboardError: '',
  ordersStatus: 'idle',
  ordersError: '',
  ordersFilter: { query: '', filter: 'All orders' },
  overviewStatus: 'idle',
  overviewError: '',
  productsStatus: 'idle',
  productsError: '',
  productSaving: false,
  productError: '',
  productFilter: { query: '', filter: 'All status' },
  editingProductId: null,
  productEditForm: null,
  deletingProduct: null,
  toast: '',
  addProductForm: { title: '', description: '', category: '', price: '', demoUrl: '' },
  productAssets: {},
  uploadStates: createUploadStates(),
  addProductSaving: false,
  addProductError: '',
  profileStatus: 'idle',
  profileError: '',
  profileSaving: false,
  profileSaved: false,
  profileForm: createProfileForm(),
  activeProfileTab: 'profile',
  reviewsStatus: 'idle',
  reviewsError: '',
  reviewsNotice: '',
  reviewDrafts: { responses: {}, flagReasons: {} },
  savingReviewId: '',
};

const sellerSlice = createSlice({
  name: 'seller',
  initialState,
  reducers: {
    setOrdersFilterField(state, action) {
      const { field, value } = action.payload;
      state.ordersFilter[field] = value;
    },
    setProductFilterField(state, action) {
      const { field, value } = action.payload;
      state.productFilter[field] = value;
    },
    openSellerProductEdit(state, action) {
      state.editingProductId = action.payload.id;
      state.productEditForm = createProductEditForm(action.payload);
      state.productError = '';
    },
    closeSellerProductEdit(state) {
      state.editingProductId = null;
      state.productEditForm = null;
    },
    setSellerProductEditField(state, action) {
      const { field, value } = action.payload;
      if (state.productEditForm) state.productEditForm[field] = value;
    },
    setDeletingSellerProduct(state, action) {
      state.deletingProduct = action.payload;
      state.productError = '';
    },
    clearDeletingSellerProduct(state) {
      state.deletingProduct = null;
    },
    dismissSellerToast(state) {
      state.toast = '';
    },
    setAddProductField(state, action) {
      const { field, value } = action.payload;
      state.addProductForm[field] = value;
    },
    setAddProductError(state, action) {
      state.addProductError = action.payload;
    },
    setProductAsset(state, action) {
      const { asset, file } = action.payload;
      if (asset === 'galleryImages') {
        const images = state.productAssets.galleryImages || [];
        if (images.length >= MAX_PRODUCT_GALLERY_IMAGES) return;
        state.productAssets.galleryImages = [...images, file];
        state.uploadStates.galleryImages.uploadedFile = `${images.length + 1} of ${MAX_PRODUCT_GALLERY_IMAGES} images uploaded`;
        state.uploadStates.galleryImages.error = '';
        return;
      }
      state.productAssets[asset] = file;
      state.uploadStates[asset] = { uploading: false, error: '', uploadedFile: file.name, previewUrl: asset === 'productImage' ? file.url : '' };
    },
    removeProductGalleryImage(state, action) {
      const images = state.productAssets.galleryImages || [];
      const index = action.payload;
      if (!Number.isInteger(index) || index < 0 || index >= images.length) return;
      state.productAssets.galleryImages = images.filter((_, imageIndex) => imageIndex !== index);
      state.uploadStates.galleryImages.uploadedFile = `${state.productAssets.galleryImages.length} of ${MAX_PRODUCT_GALLERY_IMAGES} images uploaded`;
    },
    setProductUploadState(state, action) {
      const { asset, changes } = action.payload;
      Object.assign(state.uploadStates[asset], changes);
    },
    setActiveSellerProfileTab(state, action) {
      state.activeProfileTab = action.payload;
      state.profileError = '';
    },
    setSellerProfileField(state, action) {
      const { field, value } = action.payload;
      state.profileForm[field] = value;
    },
    setSellerProfileImage(state, action) {
      if (state.profile) state.profile.profileImage = action.payload;
    },
    setSellerProfileError(state, action) {
      state.profileError = action.payload;
    },
    clearSellerProfileError(state) {
      state.profileError = '';
    },
    clearSellerProfileSaved(state) {
      state.profileSaved = false;
    },
    setSellerReviewDraft(state, action) {
      const { reviewId, field, value } = action.payload;
      state.reviewDrafts[field][reviewId] = value;
    },
    clearSellerReviewNotice(state) {
      state.reviewsNotice = '';
    },
  },
  extraReducers(builder) {
    builder
      .addCase(fetchSellerDashboard.pending, (state) => {
        state.dashboardStatus = 'loading';
        state.dashboardError = '';
      })
      .addCase(fetchSellerDashboard.fulfilled, (state, action) => {
        state.dashboardStatus = 'succeeded';
        state.products = action.payload.products;
        state.orders = action.payload.orders;
        state.profile = action.payload.profile;
        state.overview = action.payload.overview;
      })
      .addCase(fetchSellerDashboard.rejected, (state, action) => {
        state.dashboardStatus = 'failed';
        state.dashboardError = action.error.message || 'Unable to load dashboard.';
      })
      .addCase(fetchSellerOrders.pending, (state) => {
        state.ordersStatus = 'loading';
        state.ordersError = '';
      })
      .addCase(fetchSellerOrders.fulfilled, (state, action) => {
        state.ordersStatus = 'succeeded';
        state.orders = action.payload;
      })
      .addCase(fetchSellerOrders.rejected, (state, action) => {
        state.ordersStatus = 'failed';
        state.ordersError = action.error.message || 'Unable to load orders.';
      })
      .addCase(fetchSellerOverview.pending, (state) => {
        state.overviewStatus = 'loading';
        state.overviewError = '';
      })
      .addCase(fetchSellerOverview.fulfilled, (state, action) => {
        state.overviewStatus = 'succeeded';
        state.overview = action.payload;
      })
      .addCase(fetchSellerOverview.rejected, (state, action) => {
        state.overviewStatus = 'failed';
        state.overviewError = action.error.message || 'Unable to load seller payment activity.';
      })
      .addCase(fetchSellerProducts.pending, (state) => {
        state.productsStatus = 'loading';
        state.productsError = '';
      })
      .addCase(fetchSellerProducts.fulfilled, (state, action) => {
        state.productsStatus = 'succeeded';
        state.products = action.payload;
      })
      .addCase(fetchSellerProducts.rejected, (state, action) => {
        state.productsStatus = 'failed';
        state.productsError = action.error.message || 'Unable to load products.';
      })
      .addCase(fetchSellerProfile.pending, (state) => {
        state.profileStatus = 'loading';
        state.profileError = '';
      })
      .addCase(fetchSellerProfile.fulfilled, (state, action) => {
        state.profileStatus = 'succeeded';
        state.profile = action.payload;
        state.profileForm = createProfileForm(action.payload);
      })
      .addCase(fetchSellerProfile.rejected, (state, action) => {
        state.profileStatus = 'failed';
        state.profileError = action.error.message || 'Unable to load seller profile.';
      })
      .addCase(fetchSellerReviews.pending, (state) => {
        state.reviewsStatus = 'loading';
        state.reviewsError = '';
      })
      .addCase(fetchSellerReviews.fulfilled, (state, action) => {
        state.reviewsStatus = 'succeeded';
        state.reviews = action.payload;
        state.reviewDrafts.responses = Object.fromEntries(action.payload.map((review) => [review.id, review.sellerResponse || '']));
        state.reviewDrafts.flagReasons = Object.fromEntries(action.payload.map((review) => [review.id, review.sellerFlagReason || '']));
      })
      .addCase(fetchSellerReviews.rejected, (state, action) => {
        state.reviewsStatus = 'failed';
        state.reviewsError = action.error.message || 'Unable to load reviews.';
      })
      .addCase(createSellerProduct.pending, (state) => {
        state.addProductSaving = true;
        state.addProductError = '';
      })
      .addCase(createSellerProduct.fulfilled, (state, action) => {
        state.addProductSaving = false;
        state.products = [action.payload, ...state.products];
        state.addProductForm = { title: '', description: '', category: '', price: '', demoUrl: '' };
        state.productAssets = {};
        state.uploadStates = createUploadStates();
      })
      .addCase(createSellerProduct.rejected, (state, action) => {
        state.addProductSaving = false;
        state.addProductError = action.error.message || 'Unable to save product.';
      })
      .addCase(updateSellerProduct.pending, (state) => {
        state.productSaving = true;
        state.productError = '';
      })
      .addCase(updateSellerProduct.fulfilled, (state, action) => {
        state.productSaving = false;
        state.products = state.products.map((product) => product.id === action.payload.id
          ? { ...product, ...action.payload.product, sales: product.sales, revenue: product.revenue }
          : product);
        state.editingProductId = null;
        state.productEditForm = null;
        state.toast = 'All product details saved';
      })
      .addCase(updateSellerProduct.rejected, (state, action) => {
        state.productSaving = false;
        state.productError = action.error.message || 'Unable to save product.';
      })
      .addCase(deleteSellerProduct.pending, (state) => {
        state.productSaving = true;
        state.productError = '';
      })
      .addCase(deleteSellerProduct.fulfilled, (state, action) => {
        state.productSaving = false;
        state.products = state.products.filter((product) => product.id !== action.payload.id);
        state.deletingProduct = null;
        state.toast = 'Product deleted';
      })
      .addCase(deleteSellerProduct.rejected, (state, action) => {
        state.productSaving = false;
        state.productError = action.error.message || 'Unable to delete product.';
      })
      .addCase(saveSellerProfile.pending, (state) => {
        state.profileSaving = true;
        state.profileError = '';
        state.profileSaved = false;
      })
      .addCase(saveSellerProfile.fulfilled, (state, action) => {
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
      .addCase(saveSellerProfile.rejected, (state, action) => {
        state.profileSaving = false;
        state.profileError = action.error.message || 'Unable to save changes.';
      })
      .addCase(updateSellerReview.pending, (state, action) => {
        state.savingReviewId = action.meta.arg.reviewId;
        state.reviewsError = '';
        state.reviewsNotice = '';
      })
      .addCase(updateSellerReview.fulfilled, (state, action) => {
        state.savingReviewId = '';
        state.reviews = state.reviews.map((review) => review.id === action.payload.reviewId
          ? { ...review, ...action.payload.review }
          : review);
        state.reviewsNotice = action.payload.successMessage;
      })
      .addCase(updateSellerReview.rejected, (state, action) => {
        state.savingReviewId = '';
        state.reviewsError = action.error.message || 'Unable to update review.';
      });
  },
});

export const {
  clearDeletingSellerProduct,
  clearSellerProfileError,
  clearSellerProfileSaved,
  clearSellerReviewNotice,
  closeSellerProductEdit,
  dismissSellerToast,
  openSellerProductEdit,
  removeProductGalleryImage,
  setActiveSellerProfileTab,
  setAddProductError,
  setAddProductField,
  setDeletingSellerProduct,
  setOrdersFilterField,
  setProductAsset,
  setProductFilterField,
  setProductUploadState,
  setSellerProductEditField,
  setSellerProfileError,
  setSellerProfileImage,
  setSellerProfileField,
  setSellerReviewDraft,
} = sellerSlice.actions;

export default sellerSlice.reducer;
