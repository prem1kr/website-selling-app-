import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import requestJson from '../../redux/requestJson';
import { MAX_PRODUCT_GALLERY_IMAGES } from '../../product-gallery';

const initialProductForm = {
  title: '',
  description: '',
  category: '',
  price: '',
  version: '1.0.0',
  status: 'Review',
  demoUrl: '',
  fileSize: '',
  tech: '',
  features: '',
  includes: '',
};

function createProductForm(product) {
  return {
    title: product.title || '',
    category: product.category || '',
    price: String(product.price ?? ''),
    status: product.status || 'Review',
    description: product.description || '',
    demoUrl: product.demoUrl || '',
    sourceFile: product.sourceFile || '',
    productImage: product.productImage || '',
    demoVideo: product.demoVideo || '',
    features: (product.features || []).join('\n'),
    includes: (product.includes || []).join('\n'),
    tech: (product.tech || []).join('\n'),
    fileSize: product.fileSize || '',
    version: product.version || '1.0.0',
  };
}

function createUploadStates() {
  return {
    sourceFile: { uploading: false, error: '', uploadedFile: '', previewUrl: '' },
    appFile: { uploading: false, error: '', uploadedFile: '', previewUrl: '' },
    productImage: { uploading: false, error: '', uploadedFile: '', previewUrl: '' },
    galleryImages: { uploading: false, error: '', uploadedFile: '', previewUrl: '' },
    demoVideo: { uploading: false, error: '', uploadedFile: '', previewUrl: '' },
  };
}

function createUserForm(user) {
  return {
    name: user.name || '',
    email: user.email || '',
    phone: user.phone || '',
    role: user.role || 'buyer',
  };
}

function parseLines(value) {
  return String(value || '').split('\n').map((item) => item.trim()).filter(Boolean);
}

export const fetchAdminOverview = createAsyncThunk('admin/fetchOverview', async () => {
  const result = await requestJson('/api/admin/overview');
  return result.data;
});

export const fetchAdminSettings = createAsyncThunk('admin/fetchSettings', async () => {
  const result = await requestJson('/api/admin/settings');
  return result.data;
});

export const saveAdminSettings = createAsyncThunk('admin/saveSettings', async (settings) => {
  const result = await requestJson('/api/admin/settings', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(settings),
  });
  return result.data;
});

export const updateAdminSubmission = createAsyncThunk(
  'admin/updateSubmission',
  async ({ product, status }) => {
    const result = await requestJson(`/api/products/${product.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    return { previousStatus: product.status, product: result.data };
  },
);

export const fetchAdminPayouts = createAsyncThunk('admin/fetchPayouts', async () => {
  const result = await requestJson('/api/admin/payouts');
  return result.data;
});

export const fetchAdminProducts = createAsyncThunk('admin/fetchProducts', async () => {
  const result = await requestJson('/api/products?mine=1');
  return result.data;
});

export const updateAdminProduct = createAsyncThunk(
  'admin/updateProduct',
  async ({ id, form }) => {
    const changes = {
      title: form.title,
      category: form.category,
      price: Number(form.price),
      status: form.status,
      description: form.description,
      demoUrl: form.demoUrl,
      sourceFile: form.sourceFile,
      productImage: form.productImage,
      demoVideo: form.demoVideo,
      features: parseLines(form.features),
      includes: parseLines(form.includes),
      tech: parseLines(form.tech),
      fileSize: form.fileSize,
      version: form.version,
    };
    const result = await requestJson(`/api/products/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(changes),
    });
    return result.data;
  },
);

export const deleteAdminProduct = createAsyncThunk('admin/deleteProduct', async (productId) => {
  await requestJson(`/api/products/${productId}`, { method: 'DELETE' });
  return productId;
});

export const createAdminProduct = createAsyncThunk(
  'admin/createProduct',
  async ({ form, assets }) => {
    const product = {
      title: form.title.trim(),
      description: form.description.trim(),
      category: form.category,
      price: Number(form.price),
      version: String(form.version || '1.0.0'),
      status: form.status,
      demoUrl: String(form.demoUrl || ''),
      sourceFile: assets.sourceFile?.url || '',
      appFile: form.category === 'Mobile app' ? assets.appFile?.url || '' : '',
      appFileName: form.category === 'Mobile app' ? assets.appFile?.name || '' : '',
      productImage: assets.galleryImages?.[0]?.url || assets.productImage?.url || '',
      galleryImages: assets.galleryImages?.map((image) => image.url) || (assets.productImage?.url ? [assets.productImage.url] : []),
      demoVideo: assets.demoVideo?.url || '',
      fileSize: String(form.fileSize || (assets.sourceFile
        ? `${(assets.sourceFile.bytes / (1024 * 1024)).toFixed(1)} MB`
        : '')),
      tech: parseLines(form.tech),
      features: parseLines(form.features),
      includes: parseLines(form.includes),
      seller: 'codeVALT Administrator',
      sales: 0,
      rating: 0,
      badge: '',
      lastUpdated: new Date().toLocaleDateString(),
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

export const fetchAdminReviews = createAsyncThunk('admin/fetchReviews', async () => {
  const result = await requestJson('/api/reviews?scope=admin');
  return result.data;
});

export const updateAdminReview = createAsyncThunk(
  'admin/updateReview',
  async ({ reviewId, changes }) => {
    await requestJson(`/api/reviews/${reviewId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(changes),
    });
    return { reviewId, changes };
  },
);

export const deleteAdminReview = createAsyncThunk('admin/deleteReview', async (reviewId) => {
  await requestJson(`/api/reviews/${reviewId}`, { method: 'DELETE' });
  return reviewId;
});

export const fetchAdminSellers = createAsyncThunk('admin/fetchSellers', async () => {
  const [usersResult, productsResult] = await Promise.all([
    requestJson('/api/admin/users?role=seller'),
    requestJson('/api/products?mine=1'),
  ]);
  const productsBySeller = new Map();
  for (const product of productsResult.data) {
    const current = productsBySeller.get(product.sellerId) || { count: 0, sales: 0, revenueByCurrency: [] };
    current.count += 1;
    current.sales += product.sales || 0;
    current.revenueByCurrency.push(...(product.revenueByCurrency || []));
    if (product.sellerId) productsBySeller.set(product.sellerId, current);
  }
  return usersResult.data.map((user) => ({
    ...user,
    ...(productsBySeller.get(user.id) || { count: 0, sales: 0, revenueByCurrency: [] }),
  }));
});

export const updateAdminSeller = createAsyncThunk(
  'admin/updateSeller',
  async ({ sellerId, isActive, sellerApproved }) => {
    const changes = {};
    if (typeof isActive === 'boolean') changes.isActive = isActive;
    if (typeof sellerApproved === 'boolean') changes.sellerApproved = sellerApproved;
    const result = await requestJson('/api/admin/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: sellerId, ...changes }),
    });
    return result.user;
  },
);

export const fetchAdminUsers = createAsyncThunk('admin/fetchUsers', async () => {
  const result = await requestJson('/api/admin/users');
  return result.data;
});

export const updateAdminUser = createAsyncThunk(
  'admin/updateUser',
  async ({ userId, changes }) => {
    const result = await requestJson('/api/admin/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, ...changes }),
    });
    return result.user;
  },
);

const initialState = {
  overview: null,
  overviewStatus: 'idle',
  overviewError: '',
  updatingSubmissionId: '',
  payouts: null,
  payoutsStatus: 'idle',
  payoutsError: '',
  payoutsFilter: { query: '', filter: 'All sellers' },
  products: [],
  productsStatus: 'idle',
  productsError: '',
  productsFilter: { query: '', filter: 'All status / category' },
  editingProductId: null,
  productEditForm: null,
  productSavingId: '',
  productError: '',
  toast: '',
  addProductForm: { ...initialProductForm },
  productAssets: {},
  uploadStates: createUploadStates(),
  addProductSaving: false,
  addProductSaved: false,
  addProductSavedStatus: 'Review',
  addProductError: '',
  reviews: [],
  reviewsStatus: 'idle',
  reviewsError: '',
  savingReviewId: '',
  sellers: [],
  sellersStatus: 'idle',
  sellersError: '',
  updatingSellerId: '',
  sellersFilter: { query: '', filter: 'All status' },
  users: [],
  usersStatus: 'idle',
  usersError: '',
  updatingUserId: '',
  editingUserId: null,
  userEditForm: null,
  usersFilter: { query: '', filter: 'All roles' },
  usersToast: '',
  settingsStatus: 'idle',
  settingsError: '',
  settingsSaving: false,
  settingsSaved: false,
  settings: {
    platformName: 'codeVALT Marketplace',
    supportEmail: 'support@vendo.com',
    contactAddress: 'hello@vendo.com',
    sellerApproval: true,
    productModeration: true,
    buyerDownloads: true,
    commission: 20,
    payoutSchedule: 'Weekly',
    payoutMode: 'manual',
    liveTransfersEnabled: false,
    paymentAlertsEnabled: true,
  },
};

const adminSlice = createSlice({
  name: 'admin',
  initialState,
  reducers: {
    setAdminFilterField(state, action) {
      const { group, field, value } = action.payload;
      state[group][field] = value;
    },
    openAdminProductEdit(state, action) {
      state.editingProductId = action.payload.id;
      state.productEditForm = createProductForm(action.payload);
      state.productError = '';
    },
    closeAdminProductEdit(state) {
      state.editingProductId = null;
      state.productEditForm = null;
    },
    setAdminProductEditField(state, action) {
      const { field, value } = action.payload;
      if (state.productEditForm) state.productEditForm[field] = value;
    },
    setAdminAddProductField(state, action) {
      const { field, value } = action.payload;
      state.addProductForm[field] = value;
    },
    setAdminProductAsset(state, action) {
      const { field, asset } = action.payload;
      if (field === 'galleryImages') {
        const images = state.productAssets.galleryImages || [];
        if (images.length >= MAX_PRODUCT_GALLERY_IMAGES) return;
        state.productAssets.galleryImages = [...images, asset];
        state.uploadStates.galleryImages.uploadedFile = `${images.length + 1} of ${MAX_PRODUCT_GALLERY_IMAGES} images uploaded`;
        state.uploadStates.galleryImages.error = '';
        return;
      }
      state.productAssets[field] = asset;
    },
    removeAdminProductGalleryImage(state, action) {
      const images = state.productAssets.galleryImages || [];
      const index = action.payload;
      if (!Number.isInteger(index) || index < 0 || index >= images.length) return;
      state.productAssets.galleryImages = images.filter((_, imageIndex) => imageIndex !== index);
      state.uploadStates.galleryImages.uploadedFile = `${state.productAssets.galleryImages.length} of ${MAX_PRODUCT_GALLERY_IMAGES} images uploaded`;
    },
    setAdminUploadState(state, action) {
      const { field, changes } = action.payload;
      state.uploadStates[field] = { ...state.uploadStates[field], ...changes };
    },
    resetAdminProductCreation(state) {
      state.addProductForm = { ...initialProductForm };
      state.productAssets = {};
      state.uploadStates = createUploadStates();
      state.addProductSaving = false;
      state.addProductSaved = false;
      state.addProductSavedStatus = 'Review';
      state.addProductError = '';
    },
    clearAdminToast(state) {
      state.toast = '';
      state.usersToast = '';
    },
    openAdminUserEdit(state, action) {
      state.editingUserId = action.payload.id;
      state.userEditForm = createUserForm(action.payload);
      state.usersError = '';
    },
    closeAdminUserEdit(state) {
      state.editingUserId = null;
      state.userEditForm = null;
    },
    setAdminUserEditField(state, action) {
      const { field, value } = action.payload;
      if (state.userEditForm) state.userEditForm[field] = value;
    },
    setAdminSettingsField(state, action) {
      const { field, value } = action.payload;
      state.settings[field] = value;
      state.settingsSaved = false;
      state.settingsError = '';
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAdminOverview.pending, (state) => {
        state.overviewStatus = 'loading';
        state.overviewError = '';
      })
      .addCase(fetchAdminOverview.fulfilled, (state, action) => {
        state.overviewStatus = 'succeeded';
        state.overview = action.payload;
      })
      .addCase(fetchAdminOverview.rejected, (state, action) => {
        state.overviewStatus = 'failed';
        state.overviewError = action.error.message || 'Unable to load admin overview.';
      })
      .addCase(fetchAdminSettings.pending, (state) => {
        state.settingsStatus = 'loading';
        state.settingsError = '';
      })
      .addCase(fetchAdminSettings.fulfilled, (state, action) => {
        state.settingsStatus = 'succeeded';
        state.settings = action.payload;
      })
      .addCase(fetchAdminSettings.rejected, (state, action) => {
        state.settingsStatus = 'failed';
        state.settingsError = action.error.message || 'Unable to load platform settings.';
      })
      .addCase(saveAdminSettings.pending, (state) => {
        state.settingsSaving = true;
        state.settingsSaved = false;
        state.settingsError = '';
      })
      .addCase(saveAdminSettings.fulfilled, (state, action) => {
        state.settingsSaving = false;
        state.settingsSaved = true;
        state.settings = action.payload;
      })
      .addCase(saveAdminSettings.rejected, (state, action) => {
        state.settingsSaving = false;
        state.settingsError = action.error.message || 'Unable to save platform settings.';
      })
      .addCase(updateAdminSubmission.pending, (state, action) => {
        state.updatingSubmissionId = action.meta.arg.product.id;
        state.overviewError = '';
      })
      .addCase(updateAdminSubmission.fulfilled, (state, action) => {
        state.updatingSubmissionId = '';
        const { previousStatus, product } = action.payload;
        if (state.overview) {
          const counts = state.overview.products.statusCounts;
          counts[previousStatus] = Math.max(0, (counts[previousStatus] || 0) - 1);
          counts[product.status] = (counts[product.status] || 0) + 1;
          state.overview.products.pendingReviewCount = Math.max(0, state.overview.products.pendingReviewCount - 1);
          state.overview.products.submissions = state.overview.products.submissions
            .filter((item) => item.id !== product.id);
        }
        state.products = state.products.map((item) => item.id === product.id ? product : item);
      })
      .addCase(updateAdminSubmission.rejected, (state, action) => {
        state.updatingSubmissionId = '';
        state.overviewError = action.error.message || 'Unable to update product submission.';
      })
      .addCase(fetchAdminPayouts.pending, (state) => {
        state.payoutsStatus = 'loading';
        state.payoutsError = '';
      })
      .addCase(fetchAdminPayouts.fulfilled, (state, action) => {
        state.payoutsStatus = 'succeeded';
        state.payouts = action.payload;
      })
      .addCase(fetchAdminPayouts.rejected, (state, action) => {
        state.payoutsStatus = 'failed';
        state.payoutsError = action.error.message || 'Unable to load seller payment activity.';
      })
      .addCase(fetchAdminProducts.pending, (state) => {
        state.productsStatus = 'loading';
        state.productsError = '';
      })
      .addCase(fetchAdminProducts.fulfilled, (state, action) => {
        state.productsStatus = 'succeeded';
        state.products = action.payload;
      })
      .addCase(fetchAdminProducts.rejected, (state, action) => {
        state.productsStatus = 'failed';
        state.productsError = action.error.message || 'Unable to load products.';
      })
      .addCase(updateAdminProduct.pending, (state, action) => {
        state.productSavingId = action.meta.arg.id;
        state.productError = '';
      })
      .addCase(updateAdminProduct.fulfilled, (state, action) => {
        state.productSavingId = '';
        state.products = state.products.map((product) => product.id === action.payload.id ? action.payload : product);
        state.overviewStatus = 'idle';
        state.editingProductId = null;
        state.productEditForm = null;
        state.toast = 'Product details updated';
      })
      .addCase(updateAdminProduct.rejected, (state, action) => {
        state.productSavingId = '';
        state.productError = action.error.message || 'Unable to update product.';
      })
      .addCase(deleteAdminProduct.pending, (state, action) => {
        state.productSavingId = action.meta.arg;
        state.productError = '';
      })
      .addCase(deleteAdminProduct.fulfilled, (state, action) => {
        state.productSavingId = '';
        state.products = state.products.filter((product) => product.id !== action.payload);
        state.overviewStatus = 'idle';
      })
      .addCase(deleteAdminProduct.rejected, (state, action) => {
        state.productSavingId = '';
        state.productError = action.error.message || 'Unable to delete product.';
      })
      .addCase(createAdminProduct.pending, (state) => {
        state.addProductSaving = true;
        state.addProductSaved = false;
        state.addProductError = '';
      })
      .addCase(createAdminProduct.fulfilled, (state, action) => {
        state.addProductSaving = false;
        state.addProductSaved = true;
        state.addProductSavedStatus = action.meta.arg.form.status;
        state.products = [action.payload, ...state.products];
        state.overviewStatus = 'idle';
        state.addProductForm = { ...initialProductForm };
        state.productAssets = {};
        state.uploadStates = createUploadStates();
      })
      .addCase(createAdminProduct.rejected, (state, action) => {
        state.addProductSaving = false;
        state.addProductError = action.error.message || 'Unable to save product.';
      })
      .addCase(fetchAdminReviews.pending, (state) => {
        state.reviewsStatus = 'loading';
        state.reviewsError = '';
      })
      .addCase(fetchAdminReviews.fulfilled, (state, action) => {
        state.reviewsStatus = 'succeeded';
        state.reviews = action.payload;
      })
      .addCase(fetchAdminReviews.rejected, (state, action) => {
        state.reviewsStatus = 'failed';
        state.reviewsError = action.error.message || 'Unable to load reviews.';
      })
      .addCase(updateAdminReview.pending, (state, action) => {
        state.savingReviewId = action.meta.arg.reviewId;
        state.reviewsError = '';
      })
      .addCase(updateAdminReview.fulfilled, (state, action) => {
        state.savingReviewId = '';
        const { reviewId, changes } = action.payload;
        state.reviews = state.reviews.map((review) => review.id === reviewId
          ? {
            ...review,
            ...(changes.status ? { status: changes.status } : {}),
            ...(changes.clearFlag ? { sellerFlag: false, sellerFlagReason: '' } : {}),
          }
          : review);
      })
      .addCase(updateAdminReview.rejected, (state, action) => {
        state.savingReviewId = '';
        state.reviewsError = action.error.message || 'Unable to update review.';
      })
      .addCase(deleteAdminReview.pending, (state, action) => {
        state.savingReviewId = action.meta.arg;
        state.reviewsError = '';
      })
      .addCase(deleteAdminReview.fulfilled, (state, action) => {
        state.savingReviewId = '';
        state.reviews = state.reviews.filter((review) => review.id !== action.payload);
      })
      .addCase(deleteAdminReview.rejected, (state, action) => {
        state.savingReviewId = '';
        state.reviewsError = action.error.message || 'Unable to remove review.';
      })
      .addCase(fetchAdminSellers.pending, (state) => {
        state.sellersStatus = 'loading';
        state.sellersError = '';
      })
      .addCase(fetchAdminSellers.fulfilled, (state, action) => {
        state.sellersStatus = 'succeeded';
        state.sellers = action.payload;
      })
      .addCase(fetchAdminSellers.rejected, (state, action) => {
        state.sellersStatus = 'failed';
        state.sellersError = action.error.message || 'Unable to load sellers.';
      })
      .addCase(updateAdminSeller.pending, (state, action) => {
        state.updatingSellerId = action.meta.arg.sellerId;
        state.sellersError = '';
      })
      .addCase(updateAdminSeller.fulfilled, (state, action) => {
        state.updatingSellerId = '';
        state.sellers = state.sellers.map((seller) => seller.id === action.payload.id
          ? { ...seller, ...action.payload }
          : seller);
        state.users = state.users.map((user) => user.id === action.payload.id
          ? { ...user, ...action.payload }
          : user);
        state.overviewStatus = 'idle';
        state.payoutsStatus = 'idle';
      })
      .addCase(updateAdminSeller.rejected, (state, action) => {
        state.updatingSellerId = '';
        state.sellersError = action.error.message || 'Unable to update seller.';
      })
      .addCase(fetchAdminUsers.pending, (state) => {
        state.usersStatus = 'loading';
        state.usersError = '';
      })
      .addCase(fetchAdminUsers.fulfilled, (state, action) => {
        state.usersStatus = 'succeeded';
        state.users = action.payload;
      })
      .addCase(fetchAdminUsers.rejected, (state, action) => {
        state.usersStatus = 'failed';
        state.usersError = action.error.message || 'Unable to load users.';
      })
      .addCase(updateAdminUser.pending, (state, action) => {
        state.updatingUserId = action.meta.arg.userId;
        state.usersError = '';
      })
      .addCase(updateAdminUser.fulfilled, (state, action) => {
        state.updatingUserId = '';
        state.users = state.users.map((user) => user.id === action.payload.id ? action.payload : user);
        if (action.meta.arg.changes.role !== undefined) {
          state.sellers = [];
          state.sellersStatus = 'idle';
        } else {
          state.sellers = state.sellers.map((seller) => seller.id === action.payload.id
            ? { ...seller, ...action.payload }
            : seller);
        }
        state.overviewStatus = 'idle';
        state.payoutsStatus = 'idle';
        if (state.editingUserId === action.payload.id) {
          state.editingUserId = null;
          state.userEditForm = null;
          state.usersToast = 'User updated';
        }
      })
      .addCase(updateAdminUser.rejected, (state, action) => {
        state.updatingUserId = '';
        state.usersError = action.error.message || 'Unable to update user.';
      });
  },
});

export const {
  clearAdminToast,
  closeAdminProductEdit,
  closeAdminUserEdit,
  openAdminProductEdit,
  openAdminUserEdit,
  removeAdminProductGalleryImage,
  resetAdminProductCreation,
  setAdminAddProductField,
  setAdminFilterField,
  setAdminProductAsset,
  setAdminProductEditField,
  setAdminSettingsField,
  setAdminUploadState,
  setAdminUserEditField,
} = adminSlice.actions;

export default adminSlice.reducer;
