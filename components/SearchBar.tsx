"use client";
import { Search, X } from "lucide-react";
import React, { useState, useCallback, useEffect, useRef } from "react";
import { Product } from "@/sanity.types";
import { client } from "@/sanity/lib/client";
import Link from "next/link";
import Image from "next/image";
import { urlFor } from "@/sanity/lib/image";

const SearchBar = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Product[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isSearchActive, setIsSearchActive] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceTimer = useRef<NodeJS.Timeout | null>(null);

  const searchProducts = useCallback(async (query: string) => {
    if (query.trim().length < 2) {
      setSearchResults([]);
      return;
    }

    setIsLoading(true);
    try {
      const results = await client.fetch(
        `*[_type == "product" && (name match "*${query}*" || description match "*${query}*")] | order(name asc) [0..10] {
          _id,
          name,
          slug,
          price,
          discount,
          images,
        }`
      );
      setSearchResults(results);
    } catch (error) {
      console.error("Search error:", error);
      setSearchResults([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchQuery(value);
    setIsOpen(true);

    // Debounce the search
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }

    if (value.trim().length >= 2) {
      debounceTimer.current = setTimeout(() => {
        searchProducts(value);
      }, 300);
    } else {
      setSearchResults([]);
    }
  };

  const handleClear = () => {
    setSearchQuery("");
    setSearchResults([]);
    setIsOpen(false);
    setIsSearchActive(false);
  };

  const handleIconClick = () => {
    setIsSearchActive(true);
    setTimeout(() => inputRef.current?.focus(), 0);
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        searchRef.current &&
        !searchRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
        setIsSearchActive(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Hide/show HeaderMenu
  useEffect(() => {
    const headerMenu = document.querySelector('nav[class*="HeaderMenu"]') || 
                       document.querySelector('header nav') ||
                       document.querySelector('nav');
    
    if (headerMenu && headerMenu instanceof HTMLElement) {
      if (isSearchActive) {
        headerMenu.style.display = 'none';
      } else {
        headerMenu.style.display = '';
      }
    }
  }, [isSearchActive]);

  return (
    <div ref={searchRef} className={isSearchActive ? "absolute left-1/2 -translate-x-1/2 w-full max-w-2xl" : "relative"}>
      {/* Search Icon - Only show when not active */}
      {!isSearchActive && (
        <button
          onClick={handleIconClick}
          className="p-2 hover:text-shop_light_green hoverEffect"
          aria-label="Search"
        >
          <Search className="w-5 h-5" />
        </button>
      )}

      {/* Search Input - Takes place of HeaderMenu when active */}
      {isSearchActive && (
        <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-lg border border-gray-300 focus-within:border-shop_light_green focus-within:ring-1 focus-within:ring-shop_light_green w-full shadow-sm">
          <Search className="w-4 h-4 text-gray-400 flex-shrink-0" />
          
          <input
            ref={inputRef}
            type="text"
            placeholder="Search products..."
            value={searchQuery}
            onChange={handleInputChange}
            onFocus={() => searchQuery && setIsOpen(true)}
            className="flex-1 outline-none text-sm text-gray-700 placeholder-gray-400 bg-transparent"
            autoComplete="off"
          />

          <button
            onClick={handleClear}
            className="p-0.5 hover:text-shop_light_green flex-shrink-0"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Results Dropdown */}
          {isOpen && (
            <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-gray-200 rounded-lg shadow-lg z-50 max-h-96 overflow-y-auto">
              {isLoading ? (
                <div className="p-4 text-center text-gray-500">
                  <div className="inline-block animate-spin">
                    <Search className="w-5 h-5" />
                  </div>
                  <p className="mt-2 text-sm">Searching...</p>
                </div>
              ) : searchResults.length > 0 ? (
                <div className="p-2">
                  {searchResults.map((product) => (
                    <Link
                      key={product._id}
                      href={`/product/${product.slug?.current}`}
                      onClick={() => {
                        setIsOpen(false);
                        setSearchQuery("");
                        setIsSearchActive(false);
                      }}
                      className="flex items-center gap-3 p-2 hover:bg-gray-100 rounded-md transition-colors group"
                    >
                      {product.images?.[0] && (
                        <div className="w-12 h-12 relative flex-shrink-0 rounded overflow-hidden">
                          <Image
                            src={urlFor(product.images[0]).url()}
                            alt={product.name || "Product"}
                            fill
                            className="object-cover group-hover:scale-105 transition-transform"
                          />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-800 truncate">
                          {product.name}
                        </p>
                        <p className="text-xs text-gray-500">
                          ${product.price || "N/A"}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : searchQuery.trim().length >= 2 ? (
                <div className="p-4 text-center text-gray-500 text-sm">
                  No products found
                </div>
              ) : (
                <div className="p-4 text-center text-gray-400 text-sm">
                  Type at least 2 characters to search
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default SearchBar;