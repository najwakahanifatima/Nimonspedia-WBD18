import { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';

interface Product {
  product_id: number;
  product_name: string;
  description: string;
  price: number;
  stock: number;
  main_image_path: string;
  categories: string;
  deleted_at: string | null;
}

interface ProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  storeId: number;
  onSelectProduct: (product: Product) => void;
}

const ITEMS_PER_PAGE = 10;

function ProductModal({ isOpen, onClose, storeId, onSelectProduct }: ProductModalProps) {
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [displayedProducts, setDisplayedProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Reset when modal opens
  useEffect(() => {
    if (isOpen) {
      setAllProducts([]);
      setDisplayedProducts([]);
      setCurrentPage(1);
      setHasMore(true);
      setSearch('');
      fetchProducts();
    }
  }, [isOpen, storeId]);

  // Fetch all products from API
  const fetchProducts = async (searchQuery: string = '') => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get(`/app/controller/buyer/store.php?action=get&id=${storeId}`);

      if (response.data.success && response.data.products) {
        let availableProducts = response.data.products;
        availableProducts = availableProducts.filter(
          (p: Product) => p.stock > 0 && !p.deleted_at
        );

        // Apply search filter if provided
        if (searchQuery) {
          const query = searchQuery.toLowerCase();
          availableProducts = availableProducts.filter((p: Product) =>
            p.product_name.toLowerCase().includes(query)
          );
        }

        setAllProducts(availableProducts);

        // Load first page immediately
        const firstPage = availableProducts.slice(0, ITEMS_PER_PAGE);
        setDisplayedProducts(firstPage);
        setCurrentPage(1);
        setHasMore(availableProducts.length > ITEMS_PER_PAGE);
      } else {
        setError('Gagal memuat produk');
      }
    } catch (err) {
      console.error('Error fetching products:', err);
      setError('Gagal memuat produk dari toko');
    } finally {
      setLoading(false);
    }
  };

  // Load more products when scrolling
  const loadMoreProducts = useCallback(() => {
    if (loadingMore || !hasMore) return;

    setLoadingMore(true);

    setTimeout(() => {
      const nextPage = currentPage + 1;
      const startIndex = currentPage * ITEMS_PER_PAGE;
      const endIndex = startIndex + ITEMS_PER_PAGE;
      const nextProducts = allProducts.slice(startIndex, endIndex);

      if (nextProducts.length > 0) {
        setDisplayedProducts(prev => [...prev, ...nextProducts]);
        setCurrentPage(nextPage);
        setHasMore(endIndex < allProducts.length);
      } else {
        setHasMore(false);
      }

      setLoadingMore(false);
    }, 300); // Small delay
  }, [currentPage, allProducts, loadingMore, hasMore]);

  // Handle scroll event
  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const target = e.currentTarget;
    const scrollBottom = target.scrollHeight - target.scrollTop - target.clientHeight;

    // Load more
    if (scrollBottom < 100 && hasMore && !loadingMore) {
      loadMoreProducts();
    }
  }, [hasMore, loadingMore, loadMoreProducts]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchProducts(search);
  };

  const handleSelectProduct = (product: Product) => {
    onSelectProduct(product);
    onClose();
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(price);
  };

  if (!isOpen) return null;

  const getImagePath = (path: string | null) => {
    if (!path) return '/placeholder.jpg';
    return path.startsWith('/public')
      ? path
      : `/public/uploads/products/${path}`;
  };


  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[80vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">Pilih Produk</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Search */}
        <div className="px-6 py-3 border-b border-gray-100">
          <form onSubmit={handleSearch} className="flex gap-2">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari produk..."
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
            />
            <button
              type="submit"
              className="px-4 py-2 bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 transition text-sm font-medium"
            >
              Cari
            </button>
          </form>
        </div>

        {/* Product List */}
        <div
          ref={scrollContainerRef}
          className="flex-1 overflow-y-auto px-6 py-4"
          onScroll={handleScroll}
        >
          {loading ? (
            <div className="flex items-center justify-center h-40">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600" />
            </div>
          ) : error ? (
            <div className="flex items-center justify-center h-40 text-red-600 text-sm">
              {error}
            </div>
          ) : displayedProducts.length === 0 ? (
            <div className="flex items-center justify-center h-40 text-gray-400 text-sm">
              Tidak ada produk tersedia
            </div>
          ) : (
            <>
              <div className="space-y-3">
                {displayedProducts.map((product) => (
                <button
                  key={product.product_id}
                  onClick={() => handleSelectProduct(product)}
                  className="w-full flex items-center gap-4 p-3 border border-gray-200 rounded-lg hover:border-emerald-500 hover:bg-emerald-50 transition text-left"
                >
                  {/* Product Image */}
                  <div className="shrink-0 w-16 h-16 bg-gray-100 rounded-lg overflow-hidden">
                    {product.main_image_path ? (
                      <img
                        src={getImagePath(product.main_image_path)}
                        alt={product.product_name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-400">
                        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                      </div>
                    )}
                  </div>

                  {/* Product Info */}
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-gray-900 truncate text-sm">
                      {product.product_name}
                    </h3>
                    <p className="text-xs text-gray-500 truncate mt-0.5">
                      {product.categories}
                    </p>
                    <div className="flex items-center gap-3 mt-1">
                      <p className="text-sm font-semibold text-emerald-600">
                        {formatPrice(product.price)}
                      </p>
                      <p className="text-xs text-gray-500">
                        Stok: {product.stock}
                      </p>
                    </div>
                  </div>

                  {/* Arrow Icon */}
                  <div className="shrink-0 text-gray-400">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                </button>
              ))}
              </div>

              {/* Loading more */}
              {loadingMore && (
                <div className="flex justify-center py-4">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-emerald-600" />
                </div>
              )}

              {/* End of list */}
              {!hasMore && displayedProducts.length > 0 && (
                <div className="text-center py-4 text-xs text-gray-400">
                  Semua produk telah dimuat
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default ProductModal;
