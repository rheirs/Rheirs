/**
 * Supabase Database Types
 *
 * Type definitions for the database schema.
 * These should ideally be generated from the actual schema using the Supabase CLI,
 * but for now we'll use a basic structure that matches your tables.
 *
 * To generate types automatically:
 * npx supabase gen types typescript --project-id <project-id> > src/types/supabase.ts
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          user_id: string
          username: string
          display_name: string | null
          bio: string | null
          avatar_url: string | null
          banner_url: string | null
          og_banner_url: string | null
          theme: string
          is_admin: boolean
          bookmarks_public: boolean
          created_at: string
          updated_at: string
          listing_status?: string | null
          is_nsfw?: boolean
        }
        Insert: {
          id?: string
          user_id: string
          username: string
          display_name?: string | null
          bio?: string | null
          avatar_url?: string | null
          banner_url?: string | null
          og_banner_url?: string | null
          theme?: string
          is_admin?: boolean
          bookmarks_public?: boolean
          created_at?: string
          updated_at?: string
          listing_status?: string | null
          is_nsfw?: boolean
        }
        Update: {
          id?: string
          user_id?: string
          username?: string
          display_name?: string | null
          bio?: string | null
          avatar_url?: string | null
          banner_url?: string | null
          og_banner_url?: string | null
          theme?: string
          is_admin?: boolean
          bookmarks_public?: boolean
          created_at?: string
          updated_at?: string
          listing_status?: string | null
          is_nsfw?: boolean
        }
        Relationships: []
      }
      sections: {
        Row: {
          id: string
          profile_id: string
          title: string
          blocks: Json
          position: number
          visible: boolean
          published: boolean
          published_at: string | null
          category_id: string | null
          view_count: number
          last_viewed_at: string | null
          last_featured_at: string | null
          is_nsfw: boolean
          og_image_url: string | null
          approval_status: string
          reviewed_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          profile_id: string
          title: string
          blocks?: Json
          position?: number
          visible?: boolean
          published?: boolean
          published_at?: string | null
          category_id?: string | null
          view_count?: number
          last_viewed_at?: string | null
          last_featured_at?: string | null
          is_nsfw?: boolean
          og_image_url?: string | null
          approval_status?: string
          reviewed_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          profile_id?: string
          title?: string
          blocks?: Json
          position?: number
          visible?: boolean
          published?: boolean
          published_at?: string | null
          category_id?: string | null
          view_count?: number
          last_viewed_at?: string | null
          last_featured_at?: string | null
          is_nsfw?: boolean
          og_image_url?: string | null
          approval_status?: string
          reviewed_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'sections_profile_id_fkey'
            columns: ['profile_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'sections_category_id_fkey'
            columns: ['category_id']
            isOneToOne: false
            referencedRelation: 'categories'
            referencedColumns: ['id']
          },
        ]
      }
      categories: {
        Row: {
          id: string
          name: string
          slug: string
          description: string | null
          emoji: string | null
          position: number
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          slug: string
          description?: string | null
          emoji?: string | null
          position?: number
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          slug?: string
          description?: string | null
          emoji?: string | null
          position?: number
          created_at?: string
        }
        Relationships: []
      }
      bookmarks: {
        Row: {
          id: string
          profile_id: string
          section_id: string
          created_at: string
        }
        Insert: {
          id?: string
          profile_id: string
          section_id: string
          created_at?: string
        }
        Update: {
          id?: string
          profile_id?: string
          section_id?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'bookmarks_profile_id_fkey'
            columns: ['profile_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'bookmarks_section_id_fkey'
            columns: ['section_id']
            isOneToOne: false
            referencedRelation: 'sections'
            referencedColumns: ['id']
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
  }
}
