// Copyright (c) Mysten Labs, Inc.
// Modifications Copyright (c) 2024 IOTA Stiftung
// SPDX-License-Identifier: Apache-2.0

/// This module implements a marketplace where users can list and buy assets.
/// Security: Listings are stored in dynamic fields with ID as key, ensuring they can only
/// be modified through this module's entry functions.
module marketplace::contract {
  use iota::coin::{Self, Coin};
  use iota::iota::IOTA;
  use iota::dynamic_field as df;

  /// Error codes
  const ENotOwner: u64 = 0;
  const ENotListed: u64 = 1;
  const EInsufficientPayment: u64 = 2;
  const EAlreadyListed: u64 = 3;

  /// Struct representing an asset in the marketplace
  /// Note: Has `store` to allow transfer and storage in user wallets
  public struct Asset has key, store {
    id: UID,
    name: vector<u8>,
    description: vector<u8>,
    price: u64, // Price in nano IOTA
    owner: address,
  }

  /// Listing wrapper for assets on the marketplace
  /// Note: Uses `store` for dynamic field storage, but can only be accessed
  /// through this module's functions since it's stored as a dynamic field
  public struct Listing has key, store {
    id: UID,
    asset_id: ID,
    asset: Asset,
    seller: address,
    price: u64,
  }

  /// The shared marketplace object that holds all listed assets
  /// Assets are stored as dynamic object fields for security
  public struct Marketplace has key {
    id: UID,
    listing_count: u64, // Track number of listings
  }

  /// Create and share a Marketplace object.
  public fun create(ctx: &mut TxContext) {
    transfer::share_object(Marketplace {
      id: object::new(ctx),
      listing_count: 0
    })
  }

  /// Create a new asset (this gives ownership to the creator)
  public entry fun create_asset(
    name: vector<u8>,
    description: vector<u8>,
    price: u64,
    ctx: &mut TxContext
  ) {
    let asset = Asset {
      id: object::new(ctx),
      name,
      description,
      price,
      owner: ctx.sender(),
    };
    transfer::transfer(asset, ctx.sender());
  }

  /// List an asset on the marketplace
  public entry fun list_asset(
    marketplace: &mut Marketplace,
    asset: Asset,
    ctx: &mut TxContext
  ) {
    assert!(asset.owner == ctx.sender(), ENotOwner);
    
    let asset_id = object::id(&asset);
    assert!(!df::exists_(&marketplace.id, asset_id), EAlreadyListed);
    
    let price = asset.price;
    let listing = Listing {
      id: object::new(ctx),
      asset_id,
      asset,
      seller: ctx.sender(),
      price,
    };
    
    df::add(&mut marketplace.id, asset_id, listing);
    marketplace.listing_count = marketplace.listing_count + 1;
  }

  /// Delist an asset from the marketplace (returns it to owner)
  public entry fun delist_asset(
    marketplace: &mut Marketplace,
    asset_id: ID,
    ctx: &mut TxContext
  ) {
    assert!(df::exists_with_type<ID, Listing>(&marketplace.id, asset_id), ENotListed);
    
    let Listing { id, asset_id: _, asset, seller, price: _ } = df::remove(&mut marketplace.id, asset_id);
    object::delete(id);
    
    assert!(seller == ctx.sender(), ENotOwner);
    marketplace.listing_count = marketplace.listing_count - 1;
    transfer::transfer(asset, ctx.sender());
  }

  /// Buy an asset from the marketplace
  public entry fun buy_asset(
    marketplace: &mut Marketplace,
    asset_id: ID,
    payment: Coin<IOTA>,
    ctx: &mut TxContext
  ) {
    assert!(df::exists_with_type<ID, Listing>(&marketplace.id, asset_id), ENotListed);
    
    let Listing { id, asset_id: _, mut asset, seller, price } = df::remove(&mut marketplace.id, asset_id);
    object::delete(id);
    
    assert!(coin::value(&payment) >= price, EInsufficientPayment);
    
    marketplace.listing_count = marketplace.listing_count - 1;
    
    // Transfer payment to the seller
    transfer::public_transfer(payment, seller);
    
    // Transfer ownership of the asset to the buyer
    asset.owner = ctx.sender();
    transfer::transfer(asset, ctx.sender());
  }

  /// Get asset details (view functions)
  public fun get_asset_name(asset: &Asset): vector<u8> {
    asset.name
  }

  public fun get_asset_description(asset: &Asset): vector<u8> {
    asset.description
  }

  public fun get_asset_price(asset: &Asset): u64 {
    asset.price
  }

  public fun get_asset_owner(asset: &Asset): address {
    asset.owner
  }

  /// Get marketplace listing count
  public fun get_listing_count(marketplace: &Marketplace): u64 {
    marketplace.listing_count
  }

  /// Check if an asset is listed
  public fun is_listed(marketplace: &Marketplace, asset_id: ID): bool {
    df::exists_with_type<ID, Listing>(&marketplace.id, asset_id)
  }

  /// Get listing details (borrow from dynamic field)
  public fun get_listing_seller(marketplace: &Marketplace, asset_id: ID): address {
    let listing = df::borrow<ID, Listing>(&marketplace.id, asset_id);
    listing.seller
  }

  public fun get_listing_price(marketplace: &Marketplace, asset_id: ID): u64 {
    let listing = df::borrow<ID, Listing>(&marketplace.id, asset_id);
    listing.price
  }
}

