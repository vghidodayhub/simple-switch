export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      admin_chat_messages: {
        Row: {
          content: string
          created_at: string
          id: string
          role: string
          thread_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          role: string
          thread_id: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          role?: string
          thread_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_chat_messages_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "admin_chat_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_chat_threads: {
        Row: {
          created_at: string
          id: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      admit_card_content_sections: {
        Row: {
          content: string
          created_at: string
          display_order: number | null
          id: string
          is_active: boolean | null
          section_key: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          section_key: string
          title: string
          updated_at?: string
        }
        Update: {
          content?: string
          created_at?: string
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          section_key?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      admit_cards: {
        Row: {
          author_id: string | null
          content: string | null
          created_at: string
          download_link: string | null
          exam_name: string
          featured: boolean | null
          id: string
          published: boolean | null
          published_date: string | null
          slug: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          content?: string | null
          created_at?: string
          download_link?: string | null
          exam_name: string
          featured?: boolean | null
          id?: string
          published?: boolean | null
          published_date?: string | null
          slug: string
          title: string
          updated_at?: string
        }
        Update: {
          author_id?: string | null
          content?: string | null
          created_at?: string
          download_link?: string | null
          exam_name?: string
          featured?: boolean | null
          id?: string
          published?: boolean | null
          published_date?: string | null
          slug?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      affiliate_products: {
        Row: {
          affiliate_url: string
          category_id: string | null
          commission_rate: number | null
          created_at: string
          currency: string | null
          description: string | null
          id: string
          image_url: string | null
          is_active: boolean | null
          name: string
          price: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          affiliate_url: string
          category_id?: string | null
          commission_rate?: number | null
          created_at?: string
          currency?: string | null
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          name: string
          price?: number | null
          updated_at?: string
        }
        Update: {
          affiliate_url?: string
          category_id?: string | null
          commission_rate?: number | null
          created_at?: string
          currency?: string | null
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          name?: string
          price?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      ai_article_edits: {
        Row: {
          ai_model: string | null
          article_id: string
          created_at: string
          decided_at: string | null
          fields: string[]
          id: string
          previous_values: NonNullable<Json>
          proposed_values: NonNullable<Json>
          rationale: NonNullable<Json>
          status: string
          thread_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ai_model?: string | null
          article_id: string
          created_at?: string
          decided_at?: string | null
          fields?: string[]
          id?: string
          previous_values?: NonNullable<Json>
          proposed_values?: NonNullable<Json>
          rationale?: NonNullable<Json>
          status?: string
          thread_id?: string | null
          user_id: string
        }
        Update: {
          ai_model?: string | null
          article_id?: string
          created_at?: string
          decided_at?: string | null
          fields?: string[]
          id?: string
          previous_values?: NonNullable<Json>
          proposed_values?: NonNullable<Json>
          rationale?: NonNullable<Json>
          status?: string
          thread_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_article_edits_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_query_log: {
        Row: {
          answer: string | null
          chapter_id: string | null
          created_at: string
          id: string
          question: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          answer?: string | null
          chapter_id?: string | null
          created_at?: string
          id?: string
          question: string
          user_id: string
        }
        Update: {
          answer?: string | null
          chapter_id?: string | null
          created_at?: string
          id?: string
          question?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_query_log_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters_and_topics"
            referencedColumns: ["id"]
          },
        ]
      }
      article_likes: {
        Row: {
          article_id: string
          created_at: string
          id: string
          ip_address: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          article_id: string
          created_at?: string
          id?: string
          ip_address?: string | null
          user_id?: string | null
        }
        Update: {
          article_id?: string
          created_at?: string
          id?: string
          ip_address?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      article_maintenance_revisions: {
        Row: {
          article_id: string
          created_at: string
          id: string
          prior_content: string
          prior_faq_schema: Json | null
          prior_meta_description: string | null
          prior_meta_title: string | null
          prior_title: string
          telegram_post_id: string | null
        }
        ComputedFields: never
        Insert: {
          article_id: string
          created_at?: string
          id?: string
          prior_content: string
          prior_faq_schema?: Json | null
          prior_meta_description?: string | null
          prior_meta_title?: string | null
          prior_title: string
          telegram_post_id?: string | null
        }
        Update: {
          article_id?: string
          created_at?: string
          id?: string
          prior_content?: string
          prior_faq_schema?: Json | null
          prior_meta_description?: string | null
          prior_meta_title?: string | null
          prior_title?: string
          telegram_post_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "article_maintenance_revisions_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
        ]
      }
      article_maintenance_runs: {
        Row: {
          detail: NonNullable<Json>
          finished_at: string | null
          run_date: string
          started_at: string
          status: string
        }
        ComputedFields: never
        Insert: {
          detail?: NonNullable<Json>
          finished_at?: string | null
          run_date: string
          started_at?: string
          status?: string
        }
        Update: {
          detail?: NonNullable<Json>
          finished_at?: string | null
          run_date?: string
          started_at?: string
          status?: string
        }
        Relationships: []
      }
      article_maintenance_settings: {
        Row: {
          enabled: boolean
          last_run_at: string | null
          pause_reason: string | null
          paused: boolean
          selected_gsc_site_url: string
          setting_key: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          enabled?: boolean
          last_run_at?: string | null
          pause_reason?: string | null
          paused?: boolean
          selected_gsc_site_url: string
          setting_key?: string
          updated_at?: string
        }
        Update: {
          enabled?: boolean
          last_run_at?: string | null
          pause_reason?: string | null
          paused?: boolean
          selected_gsc_site_url?: string
          setting_key?: string
          updated_at?: string
        }
        Relationships: []
      }
      article_shares: {
        Row: {
          article_id: string
          created_at: string
          id: string
          ip_address: string | null
          platform: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          article_id: string
          created_at?: string
          id?: string
          ip_address?: string | null
          platform: string
          user_id?: string | null
        }
        Update: {
          article_id?: string
          created_at?: string
          id?: string
          ip_address?: string | null
          platform?: string
          user_id?: string | null
        }
        Relationships: []
      }
      article_translations: {
        Row: {
          ai_summary: string | null
          article_id: string
          content: string
          created_at: string
          excerpt: string | null
          id: string
          language_code: string
          meta_description: string | null
          meta_title: string | null
          seo_keywords: string[] | null
          slug: string
          summary: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ai_summary?: string | null
          article_id: string
          content: string
          created_at?: string
          excerpt?: string | null
          id?: string
          language_code: string
          meta_description?: string | null
          meta_title?: string | null
          seo_keywords?: string[] | null
          slug: string
          summary?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          ai_summary?: string | null
          article_id?: string
          content?: string
          created_at?: string
          excerpt?: string | null
          id?: string
          language_code?: string
          meta_description?: string | null
          meta_title?: string | null
          seo_keywords?: string[] | null
          slug?: string
          summary?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      articles: {
        Row: {
          ads_enabled: boolean | null
          affiliate_products_enabled: boolean | null
          ai_keywords: string[] | null
          ai_summary: string | null
          article_schema: Json | null
          author: string
          author_id: string | null
          author_linkedin_post_urn: string | null
          canonical_url: string | null
          category_id: string
          comments_count: number | null
          content: string
          created_at: string
          excerpt: string | null
          faq_schema: Json | null
          featured: boolean | null
          has_translations: boolean | null
          id: string
          image_url: string | null
          is_premium: boolean | null
          keyword_density: number | null
          language: string | null
          language_code: string | null
          likes_count: number | null
          linkedin_post_urn: string | null
          lsi_keywords: string[] | null
          meta_description: string | null
          meta_title: string | null
          original_article_id: string | null
          posted_to_author_linkedin_at: string | null
          posted_to_linkedin_at: string | null
          premium_preview_length: number | null
          primary_keyword: string | null
          published: boolean | null
          published_at: string | null
          reading_time: number | null
          secondary_keywords: string[] | null
          seo_keywords: string[] | null
          seo_score: number | null
          shares_count: number | null
          slug: string
          status: string | null
          summary: string | null
          tags: string[] | null
          target_queries: string[] | null
          tech_meta: Json | null
          title: string
          translations_available: boolean | null
          updated_at: string
          views_count: number | null
        }
        ComputedFields: never
        Insert: {
          ads_enabled?: boolean | null
          affiliate_products_enabled?: boolean | null
          ai_keywords?: string[] | null
          ai_summary?: string | null
          article_schema?: Json | null
          author?: string
          author_id?: string | null
          author_linkedin_post_urn?: string | null
          canonical_url?: string | null
          category_id: string
          comments_count?: number | null
          content: string
          created_at?: string
          excerpt?: string | null
          faq_schema?: Json | null
          featured?: boolean | null
          has_translations?: boolean | null
          id?: string
          image_url?: string | null
          is_premium?: boolean | null
          keyword_density?: number | null
          language?: string | null
          language_code?: string | null
          likes_count?: number | null
          linkedin_post_urn?: string | null
          lsi_keywords?: string[] | null
          meta_description?: string | null
          meta_title?: string | null
          original_article_id?: string | null
          posted_to_author_linkedin_at?: string | null
          posted_to_linkedin_at?: string | null
          premium_preview_length?: number | null
          primary_keyword?: string | null
          published?: boolean | null
          published_at?: string | null
          reading_time?: number | null
          secondary_keywords?: string[] | null
          seo_keywords?: string[] | null
          seo_score?: number | null
          shares_count?: number | null
          slug: string
          status?: string | null
          summary?: string | null
          tags?: string[] | null
          target_queries?: string[] | null
          tech_meta?: Json | null
          title: string
          translations_available?: boolean | null
          updated_at?: string
          views_count?: number | null
        }
        Update: {
          ads_enabled?: boolean | null
          affiliate_products_enabled?: boolean | null
          ai_keywords?: string[] | null
          ai_summary?: string | null
          article_schema?: Json | null
          author?: string
          author_id?: string | null
          author_linkedin_post_urn?: string | null
          canonical_url?: string | null
          category_id?: string
          comments_count?: number | null
          content?: string
          created_at?: string
          excerpt?: string | null
          faq_schema?: Json | null
          featured?: boolean | null
          has_translations?: boolean | null
          id?: string
          image_url?: string | null
          is_premium?: boolean | null
          keyword_density?: number | null
          language?: string | null
          language_code?: string | null
          likes_count?: number | null
          linkedin_post_urn?: string | null
          lsi_keywords?: string[] | null
          meta_description?: string | null
          meta_title?: string | null
          original_article_id?: string | null
          posted_to_author_linkedin_at?: string | null
          posted_to_linkedin_at?: string | null
          premium_preview_length?: number | null
          primary_keyword?: string | null
          published?: boolean | null
          published_at?: string | null
          reading_time?: number | null
          secondary_keywords?: string[] | null
          seo_keywords?: string[] | null
          seo_score?: number | null
          shares_count?: number | null
          slug?: string
          status?: string | null
          summary?: string | null
          tags?: string[] | null
          target_queries?: string[] | null
          tech_meta?: Json | null
          title?: string
          translations_available?: boolean | null
          updated_at?: string
          views_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "articles_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "articles_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "articles_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "articles_original_article_id_fkey"
            columns: ["original_article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          color: string | null
          created_at: string
          description: string | null
          id: string
          name: string
          parent_id: string | null
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          color?: string | null
          created_at?: string
          description?: string | null
          id?: string
          name: string
          parent_id?: string | null
          slug: string
          updated_at?: string
        }
        Update: {
          color?: string | null
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          parent_id?: string | null
          slug?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "categories_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      chapters_and_topics: {
        Row: {
          category_id: string
          created_at: string
          id: string
          is_published: boolean
          language: string
          notes_markdown: string | null
          seo_description: string | null
          seo_title: string | null
          slug: string
          sort_order: number
          source_document_id: string | null
          subject: string
          summary: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category_id: string
          created_at?: string
          id?: string
          is_published?: boolean
          language?: string
          notes_markdown?: string | null
          seo_description?: string | null
          seo_title?: string | null
          slug: string
          sort_order?: number
          source_document_id?: string | null
          subject: string
          summary?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          category_id?: string
          created_at?: string
          id?: string
          is_published?: boolean
          language?: string
          notes_markdown?: string | null
          seo_description?: string | null
          seo_title?: string | null
          slug?: string
          sort_order?: number
          source_document_id?: string | null
          subject?: string
          summary?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "chapters_and_topics_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "exam_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chapters_and_topics_source_document_id_fkey"
            columns: ["source_document_id"]
            isOneToOne: false
            referencedRelation: "user_pdf_documents"
            referencedColumns: ["id"]
          },
        ]
      }
      comments: {
        Row: {
          article_id: string
          author_email: string | null
          author_name: string | null
          content: string
          created_at: string
          id: string
          is_approved: boolean
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          article_id: string
          author_email?: string | null
          author_name?: string | null
          content: string
          created_at?: string
          id?: string
          is_approved?: boolean
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          article_id?: string
          author_email?: string | null
          author_name?: string | null
          content?: string
          created_at?: string
          id?: string
          is_approved?: boolean
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "comments_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
        ]
      }
      corpus_drive_folders: {
        Row: {
          created_at: string
          drive_folder_id: string
          id: string
          name: string
          parent_drive_id: string | null
          path: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          drive_folder_id: string
          id?: string
          name: string
          parent_drive_id?: string | null
          path: string
        }
        Update: {
          created_at?: string
          drive_folder_id?: string
          id?: string
          name?: string
          parent_drive_id?: string | null
          path?: string
        }
        Relationships: []
      }
      courses: {
        Row: {
          category: string
          created_at: string
          id: string
          is_active: boolean
          mode: string
          provider: string | null
          rating: number | null
          slug: string
          sort_order: number
          start_date: string | null
          title: string
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          id?: string
          is_active?: boolean
          mode?: string
          provider?: string | null
          rating?: number | null
          slug: string
          sort_order?: number
          start_date?: string | null
          title: string
          updated_at?: string
          url: string
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          is_active?: boolean
          mode?: string
          provider?: string | null
          rating?: number | null
          slug?: string
          sort_order?: number
          start_date?: string | null
          title?: string
          updated_at?: string
          url?: string
        }
        Relationships: []
      }
      cricket_matches: {
        Row: {
          created_at: string
          display_order: number | null
          id: string
          is_active: boolean | null
          match_result: string | null
          match_stage: string
          match_time: string | null
          points_table_link: string | null
          schedule_link: string | null
          sport_type: string
          status_badge: string | null
          status_color: string | null
          team1_flag_url: string | null
          team1_name: string
          team1_score: string | null
          team2_flag_url: string | null
          team2_name: string
          team2_score: string | null
          tournament: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          match_result?: string | null
          match_stage: string
          match_time?: string | null
          points_table_link?: string | null
          schedule_link?: string | null
          sport_type?: string
          status_badge?: string | null
          status_color?: string | null
          team1_flag_url?: string | null
          team1_name: string
          team1_score?: string | null
          team2_flag_url?: string | null
          team2_name: string
          team2_score?: string | null
          tournament: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          match_result?: string | null
          match_stage?: string
          match_time?: string | null
          points_table_link?: string | null
          schedule_link?: string | null
          sport_type?: string
          status_badge?: string | null
          status_color?: string | null
          team1_flag_url?: string | null
          team1_name?: string
          team1_score?: string | null
          team2_flag_url?: string | null
          team2_name?: string
          team2_score?: string | null
          tournament?: string
          updated_at?: string
        }
        Relationships: []
      }
      daily_mix_logs: {
        Row: {
          bot_message_id: number | null
          breakdown: NonNullable<Json>
          chat_id: number | null
          created_at: string
          curated_date: string
          flashcard_ids: string[]
          id: string
          published_at: string | null
          question_keys: string[]
          quiz_id: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bot_message_id?: number | null
          breakdown?: NonNullable<Json>
          chat_id?: number | null
          created_at?: string
          curated_date: string
          flashcard_ids?: string[]
          id?: string
          published_at?: string | null
          question_keys?: string[]
          quiz_id?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          bot_message_id?: number | null
          breakdown?: NonNullable<Json>
          chat_id?: number | null
          created_at?: string
          curated_date?: string
          flashcard_ids?: string[]
          id?: string
          published_at?: string | null
          question_keys?: string[]
          quiz_id?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_mix_logs_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "upsc_quizzes"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_trending_scores: {
        Row: {
          article_id: string
          engagement_score: number
          freshness_score: number
          id: string
          score_date: string
          trending_score: number
        }
        ComputedFields: never
        Insert: {
          article_id: string
          engagement_score?: number
          freshness_score?: number
          id?: string
          score_date?: string
          trending_score?: number
        }
        Update: {
          article_id?: string
          engagement_score?: number
          freshness_score?: number
          id?: string
          score_date?: string
          trending_score?: number
        }
        Relationships: [
          {
            foreignKeyName: "daily_trending_scores_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
        ]
      }
      document_embeddings: {
        Row: {
          chapter_id: string | null
          chunk_index: number | null
          content_chunk: string
          content_type: string
          created_at: string
          document_id: string | null
          embedding: string | null
          exam_category_id: string | null
          id: string
          language: string
          page_number: number | null
          source_label: string | null
          tenant_id: string | null
          token_count: number | null
          user_id: string | null
          visibility: string
        }
        ComputedFields: never
        Insert: {
          chapter_id?: string | null
          chunk_index?: number | null
          content_chunk: string
          content_type?: string
          created_at?: string
          document_id?: string | null
          embedding?: string | null
          exam_category_id?: string | null
          id?: string
          language?: string
          page_number?: number | null
          source_label?: string | null
          tenant_id?: string | null
          token_count?: number | null
          user_id?: string | null
          visibility?: string
        }
        Update: {
          chapter_id?: string | null
          chunk_index?: number | null
          content_chunk?: string
          content_type?: string
          created_at?: string
          document_id?: string | null
          embedding?: string | null
          exam_category_id?: string | null
          id?: string
          language?: string
          page_number?: number | null
          source_label?: string | null
          tenant_id?: string | null
          token_count?: number | null
          user_id?: string | null
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "document_embeddings_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters_and_topics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_embeddings_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "user_pdf_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_embeddings_exam_category_id_fkey"
            columns: ["exam_category_id"]
            isOneToOne: false
            referencedRelation: "exam_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      event_cities: {
        Row: {
          city_name: string
          city_slug: string
          country_code: string
          created_at: string
          id: string
          is_active: boolean
          region_name: string
          region_slug: string
          timezone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          city_name: string
          city_slug: string
          country_code: string
          created_at?: string
          id?: string
          is_active?: boolean
          region_name?: string
          region_slug?: string
          timezone?: string | null
          updated_at?: string
        }
        Update: {
          city_name?: string
          city_slug?: string
          country_code?: string
          created_at?: string
          id?: string
          is_active?: boolean
          region_name?: string
          region_slug?: string
          timezone?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_cities_country_code_fkey"
            columns: ["country_code"]
            isOneToOne: false
            referencedRelation: "event_countries"
            referencedColumns: ["iso_code"]
          },
        ]
      }
      event_countries: {
        Row: {
          created_at: string
          default_currency: string | null
          default_timezone: string | null
          is_active: boolean
          iso_code: string
          name: string
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          default_currency?: string | null
          default_timezone?: string | null
          is_active?: boolean
          iso_code: string
          name: string
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          default_currency?: string | null
          default_timezone?: string | null
          is_active?: boolean
          iso_code?: string
          name?: string
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      exam_agent_runs: {
        Row: {
          action: string | null
          confidence: number | null
          created_at: string
          error: string | null
          exam_id: string | null
          id: string
          input_summary: Json | null
          job_key: string
          phase: string
          prompt_version: string | null
          queue_item_id: string | null
          reason: string | null
          status: string
          tokens_used: number | null
          verdict: string | null
        }
        ComputedFields: never
        Insert: {
          action?: string | null
          confidence?: number | null
          created_at?: string
          error?: string | null
          exam_id?: string | null
          id?: string
          input_summary?: Json | null
          job_key: string
          phase?: string
          prompt_version?: string | null
          queue_item_id?: string | null
          reason?: string | null
          status?: string
          tokens_used?: number | null
          verdict?: string | null
        }
        Update: {
          action?: string | null
          confidence?: number | null
          created_at?: string
          error?: string | null
          exam_id?: string | null
          id?: string
          input_summary?: Json | null
          job_key?: string
          phase?: string
          prompt_version?: string | null
          queue_item_id?: string | null
          reason?: string | null
          status?: string
          tokens_used?: number | null
          verdict?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "exam_agent_runs_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "exam_master"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_analytics: {
        Row: {
          avg_score: number | null
          created_at: string
          exam_id: string
          id: string
          mock_attempts: number
          most_failed_topic: string | null
          stat_date: string
          updated_at: string
          views: number
        }
        ComputedFields: never
        Insert: {
          avg_score?: number | null
          created_at?: string
          exam_id: string
          id?: string
          mock_attempts?: number
          most_failed_topic?: string | null
          stat_date?: string
          updated_at?: string
          views?: number
        }
        Update: {
          avg_score?: number | null
          created_at?: string
          exam_id?: string
          id?: string
          mock_attempts?: number
          most_failed_topic?: string | null
          stat_date?: string
          updated_at?: string
          views?: number
        }
        Relationships: [
          {
            foreignKeyName: "exam_analytics_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "exam_master"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_article_links: {
        Row: {
          article_id: string
          content_type: string
          created_at: string
          display_order: number
          exam_id: string
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          article_id: string
          content_type?: string
          created_at?: string
          display_order?: number
          exam_id: string
          id?: string
          updated_at?: string
        }
        Update: {
          article_id?: string
          content_type?: string
          created_at?: string
          display_order?: number
          exam_id?: string
          id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "exam_article_links_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "exam_master"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_attempt_meta: {
        Row: {
          attempt_id: string
          created_at: string
          device: string | null
          engine_version: number
          exam_id: string | null
          filters: NonNullable<Json>
          id: string
          mode: string
          question_ids: string[]
          started_at: string | null
          state: string
          submitted_at: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attempt_id: string
          created_at?: string
          device?: string | null
          engine_version?: number
          exam_id?: string | null
          filters?: NonNullable<Json>
          id?: string
          mode?: string
          question_ids?: string[]
          started_at?: string | null
          state?: string
          submitted_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          attempt_id?: string
          created_at?: string
          device?: string | null
          engine_version?: number
          exam_id?: string | null
          filters?: NonNullable<Json>
          id?: string
          mode?: string
          question_ids?: string[]
          started_at?: string | null
          state?: string
          submitted_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "exam_attempt_meta_attempt_id_fkey"
            columns: ["attempt_id"]
            isOneToOne: true
            referencedRelation: "exam_attempts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exam_attempt_meta_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "exam_master"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_attempts: {
        Row: {
          completed_at: string | null
          correct_answers: number | null
          created_at: string | null
          id: string
          is_completed: boolean | null
          paper_id: string | null
          score: number | null
          skipped_answers: number | null
          started_at: string | null
          time_spent_seconds: number | null
          total_questions: number | null
          user_id: string | null
          wrong_answers: number | null
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          correct_answers?: number | null
          created_at?: string | null
          id?: string
          is_completed?: boolean | null
          paper_id?: string | null
          score?: number | null
          skipped_answers?: number | null
          started_at?: string | null
          time_spent_seconds?: number | null
          total_questions?: number | null
          user_id?: string | null
          wrong_answers?: number | null
        }
        Update: {
          completed_at?: string | null
          correct_answers?: number | null
          created_at?: string | null
          id?: string
          is_completed?: boolean | null
          paper_id?: string | null
          score?: number | null
          skipped_answers?: number | null
          started_at?: string | null
          time_spent_seconds?: number | null
          total_questions?: number | null
          user_id?: string | null
          wrong_answers?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "exam_attempts_paper_id_fkey"
            columns: ["paper_id"]
            isOneToOne: false
            referencedRelation: "exam_papers"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_automation_settings: {
        Row: {
          ai_enabled: boolean
          automation_mode: string
          confidence_threshold: number
          created_at: string
          exam_id: string
          id: string
          operating_mode: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ai_enabled?: boolean
          automation_mode?: string
          confidence_threshold?: number
          created_at?: string
          exam_id: string
          id?: string
          operating_mode?: string
          updated_at?: string
        }
        Update: {
          ai_enabled?: boolean
          automation_mode?: string
          confidence_threshold?: number
          created_at?: string
          exam_id?: string
          id?: string
          operating_mode?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "exam_automation_settings_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: true
            referencedRelation: "exam_master"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_blueprint_items: {
        Row: {
          created_at: string
          description: string | null
          display_order: number
          exam_category: string
          exam_type: string | null
          id: string
          kind: string
          label: string
          priority: string
          required: boolean
          slot_key: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          display_order?: number
          exam_category: string
          exam_type?: string | null
          id?: string
          kind?: string
          label: string
          priority?: string
          required?: boolean
          slot_key: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          display_order?: number
          exam_category?: string
          exam_type?: string | null
          id?: string
          kind?: string
          label?: string
          priority?: string
          required?: boolean
          slot_key?: string
          updated_at?: string
        }
        Relationships: []
      }
      exam_bookmarks: {
        Row: {
          created_at: string
          exam_id: string | null
          id: string
          note: string | null
          paper_id: string | null
          question_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          exam_id?: string | null
          id?: string
          note?: string | null
          paper_id?: string | null
          question_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          exam_id?: string | null
          id?: string
          note?: string | null
          paper_id?: string | null
          question_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "exam_bookmarks_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "exam_master"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exam_bookmarks_paper_id_fkey"
            columns: ["paper_id"]
            isOneToOne: false
            referencedRelation: "exam_papers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exam_bookmarks_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "exam_questions"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_categories: {
        Row: {
          created_at: string
          description: string | null
          icon: string | null
          id: string
          name: string
          slug: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          name: string
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          name?: string
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      exam_cluster_queries: {
        Row: {
          article_id: string | null
          category: string
          code: string
          conducted_by: string | null
          created_at: string
          drafted_at: string | null
          exam_covered: boolean
          exam_master_slug: string
          exam_name: string
          exam_slug: string
          existing_article_id: string | null
          id: string
          last_error: string | null
          priority: number
          published_at: string | null
          purpose: string | null
          sibling_type: string
          status: string
          target_query: string
          tg_chat_id: number | null
          tg_message_id: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          article_id?: string | null
          category: string
          code: string
          conducted_by?: string | null
          created_at?: string
          drafted_at?: string | null
          exam_covered?: boolean
          exam_master_slug: string
          exam_name: string
          exam_slug: string
          existing_article_id?: string | null
          id?: string
          last_error?: string | null
          priority?: number
          published_at?: string | null
          purpose?: string | null
          sibling_type: string
          status?: string
          target_query: string
          tg_chat_id?: number | null
          tg_message_id?: number | null
          updated_at?: string
        }
        Update: {
          article_id?: string | null
          category?: string
          code?: string
          conducted_by?: string | null
          created_at?: string
          drafted_at?: string | null
          exam_covered?: boolean
          exam_master_slug?: string
          exam_name?: string
          exam_slug?: string
          existing_article_id?: string | null
          id?: string
          last_error?: string | null
          priority?: number
          published_at?: string | null
          purpose?: string | null
          sibling_type?: string
          status?: string
          target_query?: string
          tg_chat_id?: number | null
          tg_message_id?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      exam_content_status: {
        Row: {
          created_at: string
          exam_id: string
          id: string
          last_verified_at: string | null
          notes: string | null
          quality_flag: string | null
          slot_key: string
          source: string
          state: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          exam_id: string
          id?: string
          last_verified_at?: string | null
          notes?: string | null
          quality_flag?: string | null
          slot_key: string
          source?: string
          state?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          exam_id?: string
          id?: string
          last_verified_at?: string | null
          notes?: string | null
          quality_flag?: string | null
          slot_key?: string
          source?: string
          state?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "exam_content_status_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "exam_master"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_daily_activity: {
        Row: {
          activity_date: string
          attempts_completed: number
          correct_answers: number
          created_at: string
          id: string
          minutes_practised: number
          questions_answered: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          activity_date?: string
          attempts_completed?: number
          correct_answers?: number
          created_at?: string
          id?: string
          minutes_practised?: number
          questions_answered?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          activity_date?: string
          attempts_completed?: number
          correct_answers?: number
          created_at?: string
          id?: string
          minutes_practised?: number
          questions_answered?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      exam_daily_goals: {
        Row: {
          accuracy_target: number
          created_at: string
          id: string
          minutes_target: number
          questions_target: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          accuracy_target?: number
          created_at?: string
          id?: string
          minutes_target?: number
          questions_target?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          accuracy_target?: number
          created_at?: string
          id?: string
          minutes_target?: number
          questions_target?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      exam_daily_mix_config: {
        Row: {
          bookmarks_weight: number
          created_at: string
          exam_id: string | null
          id: string
          is_active: boolean
          label: string
          mistakes_weight: number
          random_revision_weight: number
          total_questions: number
          updated_at: string
          weak_topics_weight: number
        }
        ComputedFields: never
        Insert: {
          bookmarks_weight?: number
          created_at?: string
          exam_id?: string | null
          id?: string
          is_active?: boolean
          label?: string
          mistakes_weight?: number
          random_revision_weight?: number
          total_questions?: number
          updated_at?: string
          weak_topics_weight?: number
        }
        Update: {
          bookmarks_weight?: number
          created_at?: string
          exam_id?: string | null
          id?: string
          is_active?: boolean
          label?: string
          mistakes_weight?: number
          random_revision_weight?: number
          total_questions?: number
          updated_at?: string
          weak_topics_weight?: number
        }
        Relationships: [
          {
            foreignKeyName: "exam_daily_mix_config_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "exam_master"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_facts: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          created_at: string
          cycle_year: number | null
          display_order: number
          exam_id: string
          fact_key: string
          id: string
          label: string | null
          retrieved_at: string | null
          slot_key: string
          source_snippet: string | null
          source_url: string | null
          unit: string | null
          updated_at: string
          value_json: Json | null
          value_text: string | null
          verification_status: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          cycle_year?: number | null
          display_order?: number
          exam_id: string
          fact_key: string
          id?: string
          label?: string | null
          retrieved_at?: string | null
          slot_key: string
          source_snippet?: string | null
          source_url?: string | null
          unit?: string | null
          updated_at?: string
          value_json?: Json | null
          value_text?: string | null
          verification_status?: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          cycle_year?: number | null
          display_order?: number
          exam_id?: string
          fact_key?: string
          id?: string
          label?: string | null
          retrieved_at?: string | null
          slot_key?: string
          source_snippet?: string | null
          source_url?: string | null
          unit?: string | null
          updated_at?: string
          value_json?: Json | null
          value_text?: string | null
          verification_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "exam_facts_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "exam_master"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_funnel_events: {
        Row: {
          article_id: string | null
          created_at: string
          exam_id: string | null
          id: string
          paper_id: string | null
          session_id: string
          step: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          article_id?: string | null
          created_at?: string
          exam_id?: string | null
          id?: string
          paper_id?: string | null
          session_id: string
          step: string
          user_id?: string | null
        }
        Update: {
          article_id?: string | null
          created_at?: string
          exam_id?: string | null
          id?: string
          paper_id?: string | null
          session_id?: string
          step?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "exam_funnel_events_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "exam_master"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_hub_sections: {
        Row: {
          content: string | null
          created_at: string
          display_order: number
          exam_id: string
          id: string
          is_published: boolean
          section_key: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          content?: string | null
          created_at?: string
          display_order?: number
          exam_id: string
          id?: string
          is_published?: boolean
          section_key: string
          title: string
          updated_at?: string
        }
        Update: {
          content?: string | null
          created_at?: string
          display_order?: number
          exam_id?: string
          id?: string
          is_published?: boolean
          section_key?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "exam_hub_sections_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "exam_master"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_important_dates: {
        Row: {
          created_at: string
          date_text: string | null
          display_order: number
          event_date: string | null
          exam_id: string
          id: string
          label: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date_text?: string | null
          display_order?: number
          event_date?: string | null
          exam_id: string
          id?: string
          label: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          date_text?: string | null
          display_order?: number
          event_date?: string | null
          exam_id?: string
          id?: string
          label?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "exam_important_dates_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "exam_master"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_job_state: {
        Row: {
          consecutive_failures: number
          created_at: string
          job_key: string
          last_result: Json | null
          last_run_at: string | null
          lease_until: string | null
          pause_reason: string | null
          paused: boolean
          paused_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          consecutive_failures?: number
          created_at?: string
          job_key: string
          last_result?: Json | null
          last_run_at?: string | null
          lease_until?: string | null
          pause_reason?: string | null
          paused?: boolean
          paused_at?: string | null
          updated_at?: string
        }
        Update: {
          consecutive_failures?: number
          created_at?: string
          job_key?: string
          last_result?: Json | null
          last_run_at?: string | null
          lease_until?: string | null
          pause_reason?: string | null
          paused?: boolean
          paused_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      exam_list: {
        Row: {
          category: string
          created_at: string
          exam_name: string
          id: string
          logo_url: string | null
          short_description: string | null
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          exam_name: string
          id?: string
          logo_url?: string | null
          short_description?: string | null
          slug: string
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          exam_name?: string
          id?: string
          logo_url?: string | null
          short_description?: string | null
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      exam_master: {
        Row: {
          category: string
          created_at: string
          duration_minutes: number | null
          exam_level: string | null
          exam_name: string
          frequency: string | null
          id: string
          legacy_exam_list_id: string | null
          logo_url: string | null
          mode: string | null
          negative_marking: string | null
          official_url: string | null
          organization: string | null
          priority: number
          seo_description: string | null
          seo_title: string | null
          short_description: string | null
          slug: string
          status: string
          subjects: string[] | null
          theme_color: string | null
          total_marks: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          duration_minutes?: number | null
          exam_level?: string | null
          exam_name: string
          frequency?: string | null
          id?: string
          legacy_exam_list_id?: string | null
          logo_url?: string | null
          mode?: string | null
          negative_marking?: string | null
          official_url?: string | null
          organization?: string | null
          priority?: number
          seo_description?: string | null
          seo_title?: string | null
          short_description?: string | null
          slug: string
          status?: string
          subjects?: string[] | null
          theme_color?: string | null
          total_marks?: number | null
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          duration_minutes?: number | null
          exam_level?: string | null
          exam_name?: string
          frequency?: string | null
          id?: string
          legacy_exam_list_id?: string | null
          logo_url?: string | null
          mode?: string | null
          negative_marking?: string | null
          official_url?: string | null
          organization?: string | null
          priority?: number
          seo_description?: string | null
          seo_title?: string | null
          short_description?: string | null
          slug?: string
          status?: string
          subjects?: string[] | null
          theme_color?: string | null
          total_marks?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      exam_papers: {
        Row: {
          answer_key_url: string | null
          created_at: string
          download_count: number | null
          duration_minutes: number | null
          exam_id: string | null
          exam_title: string | null
          file_size: number | null
          file_url: string
          id: string
          marks_per_question: number | null
          negative_marking: number | null
          paper_type: string
          parse_error: string | null
          parse_meta: NonNullable<Json>
          parsed_at: string | null
          parsing_status: string | null
          questions_count: number | null
          status: string
          storage_provider: string | null
          tier: string | null
          updated_at: string
          uploaded_by: string | null
          year: number
        }
        ComputedFields: never
        Insert: {
          answer_key_url?: string | null
          created_at?: string
          download_count?: number | null
          duration_minutes?: number | null
          exam_id?: string | null
          exam_title?: string | null
          file_size?: number | null
          file_url: string
          id?: string
          marks_per_question?: number | null
          negative_marking?: number | null
          paper_type?: string
          parse_error?: string | null
          parse_meta?: NonNullable<Json>
          parsed_at?: string | null
          parsing_status?: string | null
          questions_count?: number | null
          status?: string
          storage_provider?: string | null
          tier?: string | null
          updated_at?: string
          uploaded_by?: string | null
          year: number
        }
        Update: {
          answer_key_url?: string | null
          created_at?: string
          download_count?: number | null
          duration_minutes?: number | null
          exam_id?: string | null
          exam_title?: string | null
          file_size?: number | null
          file_url?: string
          id?: string
          marks_per_question?: number | null
          negative_marking?: number | null
          paper_type?: string
          parse_error?: string | null
          parse_meta?: NonNullable<Json>
          parsed_at?: string | null
          parsing_status?: string | null
          questions_count?: number | null
          status?: string
          storage_provider?: string | null
          tier?: string | null
          updated_at?: string
          uploaded_by?: string | null
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "exam_papers_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "exam_list"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exam_papers_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exam_papers_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_progress: {
        Row: {
          average_accuracy: number
          correct_answers: number
          created_at: string
          exam_id: string
          id: string
          last_practiced_at: string | null
          papers_attempted: number
          questions_attempted: number
          updated_at: string
          user_id: string
          weakest_topic: string | null
        }
        ComputedFields: never
        Insert: {
          average_accuracy?: number
          correct_answers?: number
          created_at?: string
          exam_id: string
          id?: string
          last_practiced_at?: string | null
          papers_attempted?: number
          questions_attempted?: number
          updated_at?: string
          user_id: string
          weakest_topic?: string | null
        }
        Update: {
          average_accuracy?: number
          correct_answers?: number
          created_at?: string
          exam_id?: string
          id?: string
          last_practiced_at?: string | null
          papers_attempted?: number
          questions_attempted?: number
          updated_at?: string
          user_id?: string
          weakest_topic?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "exam_progress_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "exam_master"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_questions: {
        Row: {
          correct_option: string | null
          created_at: string | null
          difficulty: string | null
          explanation: string | null
          extraction_confidence: number | null
          formula_used: string | null
          id: string
          is_image_based: boolean | null
          marks: number | null
          option_a: string
          option_b: string
          option_c: string
          option_d: string
          paper_id: string | null
          question_number: number
          question_text: string
          shortcut: string | null
          status: string | null
          subject: string | null
          topic: string | null
          updated_at: string | null
          validation_flags: string[]
        }
        ComputedFields: never
        Insert: {
          correct_option?: string | null
          created_at?: string | null
          difficulty?: string | null
          explanation?: string | null
          extraction_confidence?: number | null
          formula_used?: string | null
          id?: string
          is_image_based?: boolean | null
          marks?: number | null
          option_a: string
          option_b: string
          option_c: string
          option_d: string
          paper_id?: string | null
          question_number: number
          question_text: string
          shortcut?: string | null
          status?: string | null
          subject?: string | null
          topic?: string | null
          updated_at?: string | null
          validation_flags?: string[]
        }
        Update: {
          correct_option?: string | null
          created_at?: string | null
          difficulty?: string | null
          explanation?: string | null
          extraction_confidence?: number | null
          formula_used?: string | null
          id?: string
          is_image_based?: boolean | null
          marks?: number | null
          option_a?: string
          option_b?: string
          option_c?: string
          option_d?: string
          paper_id?: string | null
          question_number?: number
          question_text?: string
          shortcut?: string | null
          status?: string | null
          subject?: string | null
          topic?: string | null
          updated_at?: string | null
          validation_flags?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "exam_questions_paper_id_fkey"
            columns: ["paper_id"]
            isOneToOne: false
            referencedRelation: "exam_papers"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_resources: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          created_at: string
          cycle_year: number | null
          description: string | null
          display_order: number
          exam_id: string
          id: string
          resource_type: string
          retrieved_at: string | null
          slot_key: string
          source_snippet: string | null
          source_url: string | null
          title: string
          updated_at: string
          url: string
          verification_status: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          cycle_year?: number | null
          description?: string | null
          display_order?: number
          exam_id: string
          id?: string
          resource_type?: string
          retrieved_at?: string | null
          slot_key: string
          source_snippet?: string | null
          source_url?: string | null
          title: string
          updated_at?: string
          url: string
          verification_status?: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          cycle_year?: number | null
          description?: string | null
          display_order?: number
          exam_id?: string
          id?: string
          resource_type?: string
          retrieved_at?: string | null
          slot_key?: string
          source_snippet?: string | null
          source_url?: string | null
          title?: string
          updated_at?: string
          url?: string
          verification_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "exam_resources_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "exam_master"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_review_queue: {
        Row: {
          change_type: string
          created_at: string
          current_value: Json | null
          diff: Json | null
          exam_id: string
          id: string
          proposed: NonNullable<Json>
          retrieved_at: string | null
          review_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          slot_key: string | null
          source_id: string | null
          source_snippet: string | null
          source_url: string | null
          status: string
          target_table: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          change_type?: string
          created_at?: string
          current_value?: Json | null
          diff?: Json | null
          exam_id: string
          id?: string
          proposed?: NonNullable<Json>
          retrieved_at?: string | null
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          slot_key?: string | null
          source_id?: string | null
          source_snippet?: string | null
          source_url?: string | null
          status?: string
          target_table: string
          updated_at?: string
        }
        Update: {
          change_type?: string
          created_at?: string
          current_value?: Json | null
          diff?: Json | null
          exam_id?: string
          id?: string
          proposed?: NonNullable<Json>
          retrieved_at?: string | null
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          slot_key?: string | null
          source_id?: string | null
          source_snippet?: string | null
          source_url?: string | null
          status?: string
          target_table?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "exam_review_queue_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "exam_master"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exam_review_queue_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "exam_sources"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_settings: {
        Row: {
          created_at: string
          default_duration_minutes: number | null
          exam_id: string
          id: string
          marks_per_question: number
          negative_marking: number
          partial_marking: boolean
          passing_marks: number | null
          section_timer: boolean
          sections: NonNullable<Json>
          shuffle_options: boolean
          shuffle_questions: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          default_duration_minutes?: number | null
          exam_id: string
          id?: string
          marks_per_question?: number
          negative_marking?: number
          partial_marking?: boolean
          passing_marks?: number | null
          section_timer?: boolean
          sections?: NonNullable<Json>
          shuffle_options?: boolean
          shuffle_questions?: boolean
          updated_at?: string
        }
        Update: {
          created_at?: string
          default_duration_minutes?: number | null
          exam_id?: string
          id?: string
          marks_per_question?: number
          negative_marking?: number
          partial_marking?: boolean
          passing_marks?: number | null
          section_timer?: boolean
          sections?: NonNullable<Json>
          shuffle_options?: boolean
          shuffle_questions?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "exam_settings_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: true
            referencedRelation: "exam_master"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_sources: {
        Row: {
          check_interval_minutes: number
          created_at: string
          exam_id: string
          extract_config: Json | null
          id: string
          is_active: boolean
          last_changed_at: string | null
          last_checked_at: string | null
          last_error: string | null
          last_hash: string | null
          name: string
          priority: number
          selector: string | null
          strategy: string
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          check_interval_minutes?: number
          created_at?: string
          exam_id: string
          extract_config?: Json | null
          id?: string
          is_active?: boolean
          last_changed_at?: string | null
          last_checked_at?: string | null
          last_error?: string | null
          last_hash?: string | null
          name: string
          priority?: number
          selector?: string | null
          strategy?: string
          updated_at?: string
          url: string
        }
        Update: {
          check_interval_minutes?: number
          created_at?: string
          exam_id?: string
          extract_config?: Json | null
          id?: string
          is_active?: boolean
          last_changed_at?: string | null
          last_checked_at?: string | null
          last_error?: string | null
          last_hash?: string | null
          name?: string
          priority?: number
          selector?: string | null
          strategy?: string
          updated_at?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "exam_sources_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "exam_master"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_user_answers: {
        Row: {
          attempt_id: string | null
          created_at: string | null
          id: string
          is_correct: boolean | null
          question_id: string | null
          selected_option: string | null
          time_spent_seconds: number | null
        }
        ComputedFields: never
        Insert: {
          attempt_id?: string | null
          created_at?: string | null
          id?: string
          is_correct?: boolean | null
          question_id?: string | null
          selected_option?: string | null
          time_spent_seconds?: number | null
        }
        Update: {
          attempt_id?: string | null
          created_at?: string | null
          id?: string
          is_correct?: boolean | null
          question_id?: string | null
          selected_option?: string | null
          time_spent_seconds?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "exam_user_answers_attempt_id_fkey"
            columns: ["attempt_id"]
            isOneToOne: false
            referencedRelation: "exam_attempts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exam_user_answers_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "exam_questions"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_user_preferences: {
        Row: {
          created_at: string
          exam_id: string
          id: string
          is_primary: boolean
          priority: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          exam_id: string
          id?: string
          is_primary?: boolean
          priority?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          exam_id?: string
          id?: string
          is_primary?: boolean
          priority?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "exam_user_preferences_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "exam_master"
            referencedColumns: ["id"]
          },
        ]
      }
      explainer_cluster_queries: {
        Row: {
          angle: string
          article_id: string | null
          author_username: string
          bridges: NonNullable<Json>
          category_slug: string
          code: string
          created_at: string
          diagram: string
          drafted_at: string | null
          existing_article_id: string | null
          id: string
          last_error: string | null
          pillar: string
          pillar_name: string
          primary_sources: NonNullable<Json>
          priority: number
          published_at: string | null
          related_slugs: NonNullable<Json>
          status: string
          subcategory_slug: string
          syllabus_anchor: string
          target_query: string
          tg_chat_id: number | null
          tg_message_id: number | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          angle: string
          article_id?: string | null
          author_username: string
          bridges?: NonNullable<Json>
          category_slug: string
          code: string
          created_at?: string
          diagram?: string
          drafted_at?: string | null
          existing_article_id?: string | null
          id?: string
          last_error?: string | null
          pillar: string
          pillar_name: string
          primary_sources?: NonNullable<Json>
          priority?: number
          published_at?: string | null
          related_slugs?: NonNullable<Json>
          status?: string
          subcategory_slug: string
          syllabus_anchor: string
          target_query: string
          tg_chat_id?: number | null
          tg_message_id?: number | null
          title: string
          updated_at?: string
        }
        Update: {
          angle?: string
          article_id?: string | null
          author_username?: string
          bridges?: NonNullable<Json>
          category_slug?: string
          code?: string
          created_at?: string
          diagram?: string
          drafted_at?: string | null
          existing_article_id?: string | null
          id?: string
          last_error?: string | null
          pillar?: string
          pillar_name?: string
          primary_sources?: NonNullable<Json>
          priority?: number
          published_at?: string | null
          related_slugs?: NonNullable<Json>
          status?: string
          subcategory_slug?: string
          syllabus_anchor?: string
          target_query?: string
          tg_chat_id?: number | null
          tg_message_id?: number | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "explainer_cluster_queries_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
        ]
      }
      global_events: {
        Row: {
          city_id: string | null
          country_code: string | null
          created_at: string
          currency_code: string | null
          eligibility: string | null
          eligible_country_codes: string[]
          ends_at: string | null
          event_type: string
          format: string
          full_description: string | null
          id: string
          is_international: boolean
          is_verified: boolean
          last_verified_at: string | null
          lifecycle_status: string
          official_url: string
          organizer_name: string
          price_amount: number | null
          published_at: string | null
          registration_deadline: string | null
          slug: string
          source_event_id: string | null
          source_identity: string | null
          source_url: string | null
          starts_at: string | null
          status: string
          summary: string | null
          timezone: string
          title: string
          updated_at: string
          venue_name: string | null
          verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          city_id?: string | null
          country_code?: string | null
          created_at?: string
          currency_code?: string | null
          eligibility?: string | null
          eligible_country_codes?: string[]
          ends_at?: string | null
          event_type: string
          format?: string
          full_description?: string | null
          id?: string
          is_international?: boolean
          is_verified?: boolean
          last_verified_at?: string | null
          lifecycle_status?: string
          official_url: string
          organizer_name: string
          price_amount?: number | null
          published_at?: string | null
          registration_deadline?: string | null
          slug: string
          source_event_id?: string | null
          source_identity?: string | null
          source_url?: string | null
          starts_at?: string | null
          status?: string
          summary?: string | null
          timezone?: string
          title: string
          updated_at?: string
          venue_name?: string | null
          verified_at?: string | null
        }
        Update: {
          city_id?: string | null
          country_code?: string | null
          created_at?: string
          currency_code?: string | null
          eligibility?: string | null
          eligible_country_codes?: string[]
          ends_at?: string | null
          event_type?: string
          format?: string
          full_description?: string | null
          id?: string
          is_international?: boolean
          is_verified?: boolean
          last_verified_at?: string | null
          lifecycle_status?: string
          official_url?: string
          organizer_name?: string
          price_amount?: number | null
          published_at?: string | null
          registration_deadline?: string | null
          slug?: string
          source_event_id?: string | null
          source_identity?: string | null
          source_url?: string | null
          starts_at?: string | null
          status?: string
          summary?: string | null
          timezone?: string
          title?: string
          updated_at?: string
          venue_name?: string | null
          verified_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "global_events_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "event_cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "global_events_country_code_fkey"
            columns: ["country_code"]
            isOneToOne: false
            referencedRelation: "event_countries"
            referencedColumns: ["iso_code"]
          },
        ]
      }
      gsc_agent_runs: {
        Row: {
          created_at: string
          id: string
          kind: string
          run_date: string
          summary: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind?: string
          run_date?: string
          summary?: NonNullable<Json>
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          run_date?: string
          summary?: NonNullable<Json>
        }
        Relationships: []
      }
      gsc_config: {
        Row: {
          access_token: string | null
          client_id: string | null
          client_secret: string | null
          created_at: string
          id: string
          is_active: boolean | null
          refresh_token: string | null
          site_url: string
          token_expires_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          access_token?: string | null
          client_id?: string | null
          client_secret?: string | null
          created_at?: string
          id?: string
          is_active?: boolean | null
          refresh_token?: string | null
          site_url: string
          token_expires_at?: string | null
          updated_at?: string
        }
        Update: {
          access_token?: string | null
          client_id?: string | null
          client_secret?: string | null
          created_at?: string
          id?: string
          is_active?: boolean | null
          refresh_token?: string | null
          site_url?: string
          token_expires_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      gsc_implemented_recommendations: {
        Row: {
          after_clicks: number | null
          after_ctr: number | null
          after_impressions: number | null
          after_position: number | null
          before_clicks: number | null
          before_ctr: number | null
          before_impressions: number | null
          before_position: number | null
          created_at: string
          id: string
          implemented_at: string
          measured_at: string | null
          outcome: string | null
          outcome_reason: string | null
          payload: Json | null
          rec_key: string
          rec_type: string
          recommendation_id: string | null
          title: string | null
          topic_cluster: string | null
          url: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          after_clicks?: number | null
          after_ctr?: number | null
          after_impressions?: number | null
          after_position?: number | null
          before_clicks?: number | null
          before_ctr?: number | null
          before_impressions?: number | null
          before_position?: number | null
          created_at?: string
          id?: string
          implemented_at?: string
          measured_at?: string | null
          outcome?: string | null
          outcome_reason?: string | null
          payload?: Json | null
          rec_key: string
          rec_type: string
          recommendation_id?: string | null
          title?: string | null
          topic_cluster?: string | null
          url?: string | null
          user_id: string
        }
        Update: {
          after_clicks?: number | null
          after_ctr?: number | null
          after_impressions?: number | null
          after_position?: number | null
          before_clicks?: number | null
          before_ctr?: number | null
          before_impressions?: number | null
          before_position?: number | null
          created_at?: string
          id?: string
          implemented_at?: string
          measured_at?: string | null
          outcome?: string | null
          outcome_reason?: string | null
          payload?: Json | null
          rec_key?: string
          rec_type?: string
          recommendation_id?: string | null
          title?: string | null
          topic_cluster?: string | null
          url?: string | null
          user_id?: string
        }
        Relationships: []
      }
      gsc_insights_cache: {
        Row: {
          cache_key: string
          created_at: string
          expires_at: string
          id: string
          payload: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          cache_key: string
          created_at?: string
          expires_at: string
          id?: string
          payload: NonNullable<Json>
        }
        Update: {
          cache_key?: string
          created_at?: string
          expires_at?: string
          id?: string
          payload?: NonNullable<Json>
        }
        Relationships: []
      }
      hackathon_submissions: {
        Row: {
          created_at: string
          event_data: NonNullable<Json>
          id: string
          official_url: string
          organizer_name: string
          review_notes: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          source_url: string | null
          status: string
          submitted_by_email: string
          submitted_by_name: string
          submitted_by_role: string | null
          telegram_message_id: number | null
          telegram_notification_status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_data?: NonNullable<Json>
          id?: string
          official_url: string
          organizer_name: string
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          source_url?: string | null
          status?: string
          submitted_by_email: string
          submitted_by_name: string
          submitted_by_role?: string | null
          telegram_message_id?: number | null
          telegram_notification_status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          event_data?: NonNullable<Json>
          id?: string
          official_url?: string
          organizer_name?: string
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          source_url?: string | null
          status?: string
          submitted_by_email?: string
          submitted_by_name?: string
          submitted_by_role?: string | null
          telegram_message_id?: number | null
          telegram_notification_status?: string
          updated_at?: string
        }
        Relationships: []
      }
      hackathons: {
        Row: {
          city: string | null
          city_slug: string | null
          created_at: string
          edition_label: string | null
          editorial_intro: string | null
          eligibility_details: string | null
          eligibility_type: string
          entry_fee_inr: number | null
          event_end_date: string | null
          event_start_date: string | null
          event_status: string
          faqs: NonNullable<Json>
          full_description: string
          id: string
          image_url: string | null
          is_featured: boolean
          is_free_entry: boolean | null
          is_verified: boolean
          mode: string
          offers_certificates: boolean | null
          offers_internships: boolean | null
          official_url: string
          online_url: string | null
          organizer_name: string
          organizer_type: string
          organizer_url: string | null
          participants_count: number | null
          prize_description: string | null
          prize_pool_inr: number | null
          published_at: string | null
          registration_deadline: string | null
          registration_open: boolean | null
          registration_opens_at: string | null
          rounds: NonNullable<Json>
          seo_description: string | null
          seo_title: string | null
          series_key: string | null
          short_description: string
          slug: string
          source_id: string | null
          source_platform: string | null
          source_url: string | null
          state: string | null
          state_slug: string | null
          status: string
          tagline: string | null
          team_size_max: number | null
          team_size_min: number | null
          tech_stack: string[]
          tech_themes: string[]
          title: string
          updated_at: string
          venue_name: string | null
          verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          city?: string | null
          city_slug?: string | null
          created_at?: string
          edition_label?: string | null
          editorial_intro?: string | null
          eligibility_details?: string | null
          eligibility_type?: string
          entry_fee_inr?: number | null
          event_end_date?: string | null
          event_start_date?: string | null
          event_status?: string
          faqs?: NonNullable<Json>
          full_description?: string
          id?: string
          image_url?: string | null
          is_featured?: boolean
          is_free_entry?: boolean | null
          is_verified?: boolean
          mode?: string
          offers_certificates?: boolean | null
          offers_internships?: boolean | null
          official_url: string
          online_url?: string | null
          organizer_name: string
          organizer_type?: string
          organizer_url?: string | null
          participants_count?: number | null
          prize_description?: string | null
          prize_pool_inr?: number | null
          published_at?: string | null
          registration_deadline?: string | null
          registration_open?: boolean | null
          registration_opens_at?: string | null
          rounds?: NonNullable<Json>
          seo_description?: string | null
          seo_title?: string | null
          series_key?: string | null
          short_description?: string
          slug: string
          source_id?: string | null
          source_platform?: string | null
          source_url?: string | null
          state?: string | null
          state_slug?: string | null
          status?: string
          tagline?: string | null
          team_size_max?: number | null
          team_size_min?: number | null
          tech_stack?: string[]
          tech_themes?: string[]
          title: string
          updated_at?: string
          venue_name?: string | null
          verified_at?: string | null
        }
        Update: {
          city?: string | null
          city_slug?: string | null
          created_at?: string
          edition_label?: string | null
          editorial_intro?: string | null
          eligibility_details?: string | null
          eligibility_type?: string
          entry_fee_inr?: number | null
          event_end_date?: string | null
          event_start_date?: string | null
          event_status?: string
          faqs?: NonNullable<Json>
          full_description?: string
          id?: string
          image_url?: string | null
          is_featured?: boolean
          is_free_entry?: boolean | null
          is_verified?: boolean
          mode?: string
          offers_certificates?: boolean | null
          offers_internships?: boolean | null
          official_url?: string
          online_url?: string | null
          organizer_name?: string
          organizer_type?: string
          organizer_url?: string | null
          participants_count?: number | null
          prize_description?: string | null
          prize_pool_inr?: number | null
          published_at?: string | null
          registration_deadline?: string | null
          registration_open?: boolean | null
          registration_opens_at?: string | null
          rounds?: NonNullable<Json>
          seo_description?: string | null
          seo_title?: string | null
          series_key?: string | null
          short_description?: string
          slug?: string
          source_id?: string | null
          source_platform?: string | null
          source_url?: string | null
          state?: string | null
          state_slug?: string | null
          status?: string
          tagline?: string | null
          team_size_max?: number | null
          team_size_min?: number | null
          tech_stack?: string[]
          tech_themes?: string[]
          title?: string
          updated_at?: string
          venue_name?: string | null
          verified_at?: string | null
        }
        Relationships: []
      }
      homepage_videos: {
        Row: {
          category: string
          created_at: string
          description: string | null
          display_order: number | null
          id: string
          is_active: boolean | null
          source_run_id: string | null
          title: string
          updated_at: string
          youtube_url: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          description?: string | null
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          source_run_id?: string | null
          title: string
          updated_at?: string
          youtube_url: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string | null
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          source_run_id?: string | null
          title?: string
          updated_at?: string
          youtube_url?: string
        }
        Relationships: []
      }
      keyword_performance: {
        Row: {
          article_id: string | null
          clicks: number | null
          created_at: string | null
          ctr: number | null
          id: string
          impressions: number | null
          keyword: string
          last_checked: string | null
          search_position: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          article_id?: string | null
          clicks?: number | null
          created_at?: string | null
          ctr?: number | null
          id?: string
          impressions?: number | null
          keyword: string
          last_checked?: string | null
          search_position?: number | null
          updated_at?: string | null
        }
        Update: {
          article_id?: string | null
          clicks?: number | null
          created_at?: string | null
          ctr?: number | null
          id?: string
          impressions?: number | null
          keyword?: string
          last_checked?: string | null
          search_position?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "keyword_performance_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_article_sources: {
        Row: {
          article_id: string
          chunk_id: string | null
          concept_id: string | null
          created_at: string
          document_id: string | null
          id: string
          page_number: number | null
          source_excerpt: string | null
        }
        ComputedFields: never
        Insert: {
          article_id: string
          chunk_id?: string | null
          concept_id?: string | null
          created_at?: string
          document_id?: string | null
          id?: string
          page_number?: number | null
          source_excerpt?: string | null
        }
        Update: {
          article_id?: string
          chunk_id?: string | null
          concept_id?: string | null
          created_at?: string
          document_id?: string | null
          id?: string
          page_number?: number | null
          source_excerpt?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_article_sources_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "knowledge_articles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_article_sources_chunk_id_fkey"
            columns: ["chunk_id"]
            isOneToOne: false
            referencedRelation: "document_embeddings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_article_sources_concept_id_fkey"
            columns: ["concept_id"]
            isOneToOne: false
            referencedRelation: "knowledge_concepts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_article_sources_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "user_pdf_documents"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_articles: {
        Row: {
          canonical_url: string | null
          chapter_id: string | null
          concept_id: string | null
          content_markdown: string
          created_at: string
          created_by: string | null
          exam_category_id: string | null
          excerpt: string | null
          generation_confidence: number | null
          generation_run_id: string | null
          grounding_score: number | null
          id: string
          is_indexable: boolean
          is_published: boolean
          language: string
          origin: string
          original_generated_content: string | null
          publication_ready_at: string | null
          publication_ready_by: string | null
          publication_status: string
          published_at: string | null
          qa_issues: NonNullable<Json>
          qa_score: number | null
          quality_score: number | null
          quality_tier: string | null
          seo_description: string | null
          seo_title: string | null
          slug: string
          source_chunk_ids: string[]
          source_document_ids: string[]
          status: string
          subject: string | null
          tenant_id: string | null
          title: string
          updated_at: string
          updated_by: string | null
          verification_status: string
        }
        ComputedFields: never
        Insert: {
          canonical_url?: string | null
          chapter_id?: string | null
          concept_id?: string | null
          content_markdown: string
          created_at?: string
          created_by?: string | null
          exam_category_id?: string | null
          excerpt?: string | null
          generation_confidence?: number | null
          generation_run_id?: string | null
          grounding_score?: number | null
          id?: string
          is_indexable?: boolean
          is_published?: boolean
          language?: string
          origin?: string
          original_generated_content?: string | null
          publication_ready_at?: string | null
          publication_ready_by?: string | null
          publication_status?: string
          published_at?: string | null
          qa_issues?: NonNullable<Json>
          qa_score?: number | null
          quality_score?: number | null
          quality_tier?: string | null
          seo_description?: string | null
          seo_title?: string | null
          slug: string
          source_chunk_ids?: string[]
          source_document_ids?: string[]
          status?: string
          subject?: string | null
          tenant_id?: string | null
          title: string
          updated_at?: string
          updated_by?: string | null
          verification_status?: string
        }
        Update: {
          canonical_url?: string | null
          chapter_id?: string | null
          concept_id?: string | null
          content_markdown?: string
          created_at?: string
          created_by?: string | null
          exam_category_id?: string | null
          excerpt?: string | null
          generation_confidence?: number | null
          generation_run_id?: string | null
          grounding_score?: number | null
          id?: string
          is_indexable?: boolean
          is_published?: boolean
          language?: string
          origin?: string
          original_generated_content?: string | null
          publication_ready_at?: string | null
          publication_ready_by?: string | null
          publication_status?: string
          published_at?: string | null
          qa_issues?: NonNullable<Json>
          qa_score?: number | null
          quality_score?: number | null
          quality_tier?: string | null
          seo_description?: string | null
          seo_title?: string | null
          slug?: string
          source_chunk_ids?: string[]
          source_document_ids?: string[]
          status?: string
          subject?: string | null
          tenant_id?: string | null
          title?: string
          updated_at?: string
          updated_by?: string | null
          verification_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_articles_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters_and_topics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_articles_concept_id_fkey"
            columns: ["concept_id"]
            isOneToOne: false
            referencedRelation: "knowledge_concepts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_articles_exam_category_id_fkey"
            columns: ["exam_category_id"]
            isOneToOne: false
            referencedRelation: "exam_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_articles_generation_run_id_fkey"
            columns: ["generation_run_id"]
            isOneToOne: false
            referencedRelation: "knowledge_generation_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_concepts: {
        Row: {
          chapter_id: string | null
          created_at: string
          created_by: string | null
          description_markdown: string | null
          exam_category_id: string
          id: string
          is_published: boolean
          kind: string
          language: string
          latex: string | null
          name: string
          origin: string
          parent_id: string | null
          published_at: string | null
          slug: string
          source_document_id: string | null
          source_excerpt: string | null
          source_page: number | null
          status: string
          subject: string | null
          tenant_id: string | null
          updated_at: string
          verification_status: string
        }
        ComputedFields: never
        Insert: {
          chapter_id?: string | null
          created_at?: string
          created_by?: string | null
          description_markdown?: string | null
          exam_category_id: string
          id?: string
          is_published?: boolean
          kind?: string
          language?: string
          latex?: string | null
          name: string
          origin?: string
          parent_id?: string | null
          published_at?: string | null
          slug: string
          source_document_id?: string | null
          source_excerpt?: string | null
          source_page?: number | null
          status?: string
          subject?: string | null
          tenant_id?: string | null
          updated_at?: string
          verification_status?: string
        }
        Update: {
          chapter_id?: string | null
          created_at?: string
          created_by?: string | null
          description_markdown?: string | null
          exam_category_id?: string
          id?: string
          is_published?: boolean
          kind?: string
          language?: string
          latex?: string | null
          name?: string
          origin?: string
          parent_id?: string | null
          published_at?: string | null
          slug?: string
          source_document_id?: string | null
          source_excerpt?: string | null
          source_page?: number | null
          status?: string
          subject?: string | null
          tenant_id?: string | null
          updated_at?: string
          verification_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_concepts_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters_and_topics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_concepts_exam_category_id_fkey"
            columns: ["exam_category_id"]
            isOneToOne: false
            referencedRelation: "exam_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_concepts_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "knowledge_concepts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_concepts_source_document_id_fkey"
            columns: ["source_document_id"]
            isOneToOne: false
            referencedRelation: "user_pdf_documents"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_content_revisions: {
        Row: {
          change_reason: string | null
          changed_by: string | null
          content_id: string
          content_type: string
          created_at: string
          id: string
          new_content: Json | null
          previous_content: Json | null
          revision_number: number
        }
        ComputedFields: never
        Insert: {
          change_reason?: string | null
          changed_by?: string | null
          content_id: string
          content_type: string
          created_at?: string
          id?: string
          new_content?: Json | null
          previous_content?: Json | null
          revision_number?: number
        }
        Update: {
          change_reason?: string | null
          changed_by?: string | null
          content_id?: string
          content_type?: string
          created_at?: string
          id?: string
          new_content?: Json | null
          previous_content?: Json | null
          revision_number?: number
        }
        Relationships: []
      }
      knowledge_extraction_runs: {
        Row: {
          completed_at: string | null
          concepts_extracted: number
          created_at: string
          created_by: string | null
          document_id: string
          duplicates_detected: number
          error_message: string | null
          id: string
          invalid_items: number
          last_processed_chunk_index: number | null
          model: string | null
          processed_chunk_ids: string[]
          processed_chunks: number
          questions_extracted: number
          started_at: string
          status: string
          total_chunks: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          concepts_extracted?: number
          created_at?: string
          created_by?: string | null
          document_id: string
          duplicates_detected?: number
          error_message?: string | null
          id?: string
          invalid_items?: number
          last_processed_chunk_index?: number | null
          model?: string | null
          processed_chunk_ids?: string[]
          processed_chunks?: number
          questions_extracted?: number
          started_at?: string
          status?: string
          total_chunks?: number
          updated_at?: string
        }
        Update: {
          completed_at?: string | null
          concepts_extracted?: number
          created_at?: string
          created_by?: string | null
          document_id?: string
          duplicates_detected?: number
          error_message?: string | null
          id?: string
          invalid_items?: number
          last_processed_chunk_index?: number | null
          model?: string | null
          processed_chunk_ids?: string[]
          processed_chunks?: number
          questions_extracted?: number
          started_at?: string
          status?: string
          total_chunks?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_extraction_runs_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "user_pdf_documents"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_generated_question_sources: {
        Row: {
          chunk_id: string | null
          concept_id: string | null
          created_at: string
          document_id: string | null
          generated_question_id: string
          grounding_confidence: number | null
          id: string
          page_number: number | null
          relevance_score: number | null
          source_excerpt: string | null
        }
        ComputedFields: never
        Insert: {
          chunk_id?: string | null
          concept_id?: string | null
          created_at?: string
          document_id?: string | null
          generated_question_id: string
          grounding_confidence?: number | null
          id?: string
          page_number?: number | null
          relevance_score?: number | null
          source_excerpt?: string | null
        }
        Update: {
          chunk_id?: string | null
          concept_id?: string | null
          created_at?: string
          document_id?: string | null
          generated_question_id?: string
          grounding_confidence?: number | null
          id?: string
          page_number?: number | null
          relevance_score?: number | null
          source_excerpt?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_generated_question_sources_chunk_id_fkey"
            columns: ["chunk_id"]
            isOneToOne: false
            referencedRelation: "document_embeddings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_generated_question_sources_concept_id_fkey"
            columns: ["concept_id"]
            isOneToOne: false
            referencedRelation: "knowledge_concepts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_generated_question_sources_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "user_pdf_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_generated_question_sources_generated_question_id_fkey"
            columns: ["generated_question_id"]
            isOneToOne: false
            referencedRelation: "knowledge_generated_questions"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_generated_questions: {
        Row: {
          batch_key: string | null
          calculation_check: string | null
          canonical_url: string | null
          chapter_id: string | null
          concept_id: string | null
          correct_answer: string | null
          created_at: string
          difficulty: string | null
          duplicate_of_id: string | null
          duplicate_of_source_id: string | null
          duplicate_warning: string | null
          exam_category_id: string | null
          explanation_markdown: string | null
          generated_by: string | null
          generation_confidence: number | null
          generation_run_id: string | null
          grounding_score: number | null
          id: string
          is_indexable: boolean
          is_published: boolean
          language: string
          normalized_text: string
          options_json: Json | null
          origin: string
          publication_ready_at: string | null
          publication_ready_by: string | null
          publication_status: string
          published_at: string | null
          qa_issues: NonNullable<Json>
          qa_score: number | null
          quality_score: number | null
          quality_tier: string | null
          question_text: string
          question_type: string
          seo_description: string | null
          seo_title: string | null
          slug: string | null
          solution_markdown: string | null
          source_chunk_ids: string[]
          source_document_id: string | null
          status: string
          subject: string | null
          tenant_id: string | null
          updated_at: string
          verification_status: string
        }
        ComputedFields: never
        Insert: {
          batch_key?: string | null
          calculation_check?: string | null
          canonical_url?: string | null
          chapter_id?: string | null
          concept_id?: string | null
          correct_answer?: string | null
          created_at?: string
          difficulty?: string | null
          duplicate_of_id?: string | null
          duplicate_of_source_id?: string | null
          duplicate_warning?: string | null
          exam_category_id?: string | null
          explanation_markdown?: string | null
          generated_by?: string | null
          generation_confidence?: number | null
          generation_run_id?: string | null
          grounding_score?: number | null
          id?: string
          is_indexable?: boolean
          is_published?: boolean
          language?: string
          normalized_text: string
          options_json?: Json | null
          origin?: string
          publication_ready_at?: string | null
          publication_ready_by?: string | null
          publication_status?: string
          published_at?: string | null
          qa_issues?: NonNullable<Json>
          qa_score?: number | null
          quality_score?: number | null
          quality_tier?: string | null
          question_text: string
          question_type?: string
          seo_description?: string | null
          seo_title?: string | null
          slug?: string | null
          solution_markdown?: string | null
          source_chunk_ids?: string[]
          source_document_id?: string | null
          status?: string
          subject?: string | null
          tenant_id?: string | null
          updated_at?: string
          verification_status?: string
        }
        Update: {
          batch_key?: string | null
          calculation_check?: string | null
          canonical_url?: string | null
          chapter_id?: string | null
          concept_id?: string | null
          correct_answer?: string | null
          created_at?: string
          difficulty?: string | null
          duplicate_of_id?: string | null
          duplicate_of_source_id?: string | null
          duplicate_warning?: string | null
          exam_category_id?: string | null
          explanation_markdown?: string | null
          generated_by?: string | null
          generation_confidence?: number | null
          generation_run_id?: string | null
          grounding_score?: number | null
          id?: string
          is_indexable?: boolean
          is_published?: boolean
          language?: string
          normalized_text?: string
          options_json?: Json | null
          origin?: string
          publication_ready_at?: string | null
          publication_ready_by?: string | null
          publication_status?: string
          published_at?: string | null
          qa_issues?: NonNullable<Json>
          qa_score?: number | null
          quality_score?: number | null
          quality_tier?: string | null
          question_text?: string
          question_type?: string
          seo_description?: string | null
          seo_title?: string | null
          slug?: string | null
          solution_markdown?: string | null
          source_chunk_ids?: string[]
          source_document_id?: string | null
          status?: string
          subject?: string | null
          tenant_id?: string | null
          updated_at?: string
          verification_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_generated_questions_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters_and_topics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_generated_questions_concept_id_fkey"
            columns: ["concept_id"]
            isOneToOne: false
            referencedRelation: "knowledge_concepts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_generated_questions_duplicate_of_id_fkey"
            columns: ["duplicate_of_id"]
            isOneToOne: false
            referencedRelation: "knowledge_generated_questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_generated_questions_duplicate_of_source_id_fkey"
            columns: ["duplicate_of_source_id"]
            isOneToOne: false
            referencedRelation: "knowledge_questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_generated_questions_exam_category_id_fkey"
            columns: ["exam_category_id"]
            isOneToOne: false
            referencedRelation: "exam_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_generated_questions_generation_run_id_fkey"
            columns: ["generation_run_id"]
            isOneToOne: false
            referencedRelation: "knowledge_generation_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_generation_runs: {
        Row: {
          accepted_count: number
          chapter_id: string | null
          completed_at: string | null
          completion_tokens: number | null
          concept_id: string | null
          created_at: string
          created_by: string | null
          difficulty: string | null
          document_id: string | null
          duplicate_count: number
          error_message: string | null
          exam_category_id: string | null
          generated_count: number
          generation_type: string
          id: string
          language: string
          model: string | null
          processed_source_ids: string[]
          prompt_tokens: number | null
          prompt_version: string | null
          question_type: string | null
          rejected_count: number
          request_fingerprint: string | null
          requested_count: number
          retry_of_run_id: string | null
          source_chunk_ids: string[]
          started_at: string
          status: string
          subject: string | null
          target_length: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accepted_count?: number
          chapter_id?: string | null
          completed_at?: string | null
          completion_tokens?: number | null
          concept_id?: string | null
          created_at?: string
          created_by?: string | null
          difficulty?: string | null
          document_id?: string | null
          duplicate_count?: number
          error_message?: string | null
          exam_category_id?: string | null
          generated_count?: number
          generation_type: string
          id?: string
          language?: string
          model?: string | null
          processed_source_ids?: string[]
          prompt_tokens?: number | null
          prompt_version?: string | null
          question_type?: string | null
          rejected_count?: number
          request_fingerprint?: string | null
          requested_count?: number
          retry_of_run_id?: string | null
          source_chunk_ids?: string[]
          started_at?: string
          status?: string
          subject?: string | null
          target_length?: number | null
          updated_at?: string
        }
        Update: {
          accepted_count?: number
          chapter_id?: string | null
          completed_at?: string | null
          completion_tokens?: number | null
          concept_id?: string | null
          created_at?: string
          created_by?: string | null
          difficulty?: string | null
          document_id?: string | null
          duplicate_count?: number
          error_message?: string | null
          exam_category_id?: string | null
          generated_count?: number
          generation_type?: string
          id?: string
          language?: string
          model?: string | null
          processed_source_ids?: string[]
          prompt_tokens?: number | null
          prompt_version?: string | null
          question_type?: string | null
          rejected_count?: number
          request_fingerprint?: string | null
          requested_count?: number
          retry_of_run_id?: string | null
          source_chunk_ids?: string[]
          started_at?: string
          status?: string
          subject?: string | null
          target_length?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_generation_runs_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters_and_topics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_generation_runs_concept_id_fkey"
            columns: ["concept_id"]
            isOneToOne: false
            referencedRelation: "knowledge_concepts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_generation_runs_exam_category_id_fkey"
            columns: ["exam_category_id"]
            isOneToOne: false
            referencedRelation: "exam_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_generation_runs_retry_of_run_id_fkey"
            columns: ["retry_of_run_id"]
            isOneToOne: false
            referencedRelation: "knowledge_generation_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_qa_reviews: {
        Row: {
          checklist: NonNullable<Json>
          content_id: string
          content_type: string
          created_at: string
          id: string
          reviewed_at: string
          reviewed_by: string | null
          reviewer_notes: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          checklist?: NonNullable<Json>
          content_id: string
          content_type: string
          created_at?: string
          id?: string
          reviewed_at?: string
          reviewed_by?: string | null
          reviewer_notes?: string | null
          updated_at?: string
        }
        Update: {
          checklist?: NonNullable<Json>
          content_id?: string
          content_type?: string
          created_at?: string
          id?: string
          reviewed_at?: string
          reviewed_by?: string | null
          reviewer_notes?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      knowledge_question_sources: {
        Row: {
          chunk_id: string | null
          created_at: string
          document_id: string | null
          extracted_at: string
          extraction_confidence: number | null
          id: string
          page_number: number | null
          question_id: string
          source_excerpt: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          chunk_id?: string | null
          created_at?: string
          document_id?: string | null
          extracted_at?: string
          extraction_confidence?: number | null
          id?: string
          page_number?: number | null
          question_id: string
          source_excerpt?: string | null
          updated_at?: string
        }
        Update: {
          chunk_id?: string | null
          created_at?: string
          document_id?: string | null
          extracted_at?: string
          extraction_confidence?: number | null
          id?: string
          page_number?: number | null
          question_id?: string
          source_excerpt?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_question_sources_chunk_id_fkey"
            columns: ["chunk_id"]
            isOneToOne: false
            referencedRelation: "document_embeddings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_question_sources_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "user_pdf_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_question_sources_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "knowledge_questions"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_questions: {
        Row: {
          canonical_url: string | null
          chapter_id: string | null
          concept_id: string | null
          correct_answer: string | null
          created_at: string
          created_by: string | null
          difficulty: string
          duplicate_of_id: string | null
          exam_category_id: string
          exam_year: number | null
          id: string
          is_indexable: boolean
          language: string
          normalized_text: string | null
          options_json: NonNullable<Json>
          origin: string
          published_at: string | null
          quality_score: number | null
          question_text: string
          question_type: string
          seo_description: string | null
          seo_title: string | null
          slug: string | null
          solution_markdown: string | null
          status: string
          subject: string | null
          tenant_id: string | null
          updated_at: string
          verification_status: string
        }
        ComputedFields: never
        Insert: {
          canonical_url?: string | null
          chapter_id?: string | null
          concept_id?: string | null
          correct_answer?: string | null
          created_at?: string
          created_by?: string | null
          difficulty?: string
          duplicate_of_id?: string | null
          exam_category_id: string
          exam_year?: number | null
          id?: string
          is_indexable?: boolean
          language?: string
          normalized_text?: string | null
          options_json?: NonNullable<Json>
          origin?: string
          published_at?: string | null
          quality_score?: number | null
          question_text: string
          question_type?: string
          seo_description?: string | null
          seo_title?: string | null
          slug?: string | null
          solution_markdown?: string | null
          status?: string
          subject?: string | null
          tenant_id?: string | null
          updated_at?: string
          verification_status?: string
        }
        Update: {
          canonical_url?: string | null
          chapter_id?: string | null
          concept_id?: string | null
          correct_answer?: string | null
          created_at?: string
          created_by?: string | null
          difficulty?: string
          duplicate_of_id?: string | null
          exam_category_id?: string
          exam_year?: number | null
          id?: string
          is_indexable?: boolean
          language?: string
          normalized_text?: string | null
          options_json?: NonNullable<Json>
          origin?: string
          published_at?: string | null
          quality_score?: number | null
          question_text?: string
          question_type?: string
          seo_description?: string | null
          seo_title?: string | null
          slug?: string | null
          solution_markdown?: string | null
          status?: string
          subject?: string | null
          tenant_id?: string | null
          updated_at?: string
          verification_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_questions_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters_and_topics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_questions_concept_id_fkey"
            columns: ["concept_id"]
            isOneToOne: false
            referencedRelation: "knowledge_concepts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_questions_duplicate_of_id_fkey"
            columns: ["duplicate_of_id"]
            isOneToOne: false
            referencedRelation: "knowledge_questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_questions_exam_category_id_fkey"
            columns: ["exam_category_id"]
            isOneToOne: false
            referencedRelation: "exam_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      languages: {
        Row: {
          code: string
          created_at: string
          id: string
          is_active: boolean
          is_default: boolean
          name: string
          native_name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          id?: string
          is_active?: boolean
          is_default?: boolean
          name: string
          native_name: string
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          is_active?: boolean
          is_default?: boolean
          name?: string
          native_name?: string
          updated_at?: string
        }
        Relationships: []
      }
      linkedin_author_accounts: {
        Row: {
          author_id: string
          created_at: string
          daily_limit: number
          hashtags: string[]
          is_active: boolean
          last_error: string | null
          member_urn: string | null
          min_gap_hours: number
          paused_until: string | null
          secret_name: string | null
          updated_at: string
          username: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          created_at?: string
          daily_limit?: number
          hashtags?: string[]
          is_active?: boolean
          last_error?: string | null
          member_urn?: string | null
          min_gap_hours?: number
          paused_until?: string | null
          secret_name?: string | null
          updated_at?: string
          username: string
        }
        Update: {
          author_id?: string
          created_at?: string
          daily_limit?: number
          hashtags?: string[]
          is_active?: boolean
          last_error?: string | null
          member_urn?: string | null
          min_gap_hours?: number
          paused_until?: string | null
          secret_name?: string | null
          updated_at?: string
          username?: string
        }
        Relationships: [
          {
            foreignKeyName: "linkedin_author_accounts_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "linkedin_author_accounts_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: true
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      linkedin_config: {
        Row: {
          id: string
          member_sub: string
          member_urn: string
          name: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          member_sub: string
          member_urn: string
          name?: string | null
          updated_at?: string
        }
        Update: {
          id?: string
          member_sub?: string
          member_urn?: string
          name?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      linkedin_post_log: {
        Row: {
          article_id: string | null
          author_id: string | null
          caption: string | null
          error: string | null
          hashtags: string[] | null
          id: string
          job_id: string | null
          post_urn: string | null
          posted_at: string
          status: string
        }
        ComputedFields: never
        Insert: {
          article_id?: string | null
          author_id?: string | null
          caption?: string | null
          error?: string | null
          hashtags?: string[] | null
          id?: string
          job_id?: string | null
          post_urn?: string | null
          posted_at?: string
          status?: string
        }
        Update: {
          article_id?: string | null
          author_id?: string | null
          caption?: string | null
          error?: string | null
          hashtags?: string[] | null
          id?: string
          job_id?: string | null
          post_urn?: string | null
          posted_at?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "linkedin_post_log_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "private_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      monetization_analytics: {
        Row: {
          article_id: string | null
          created_at: string
          currency: string | null
          event_type: string
          id: string
          ip_address: string | null
          metadata: Json | null
          revenue_amount: number | null
          user_agent: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          article_id?: string | null
          created_at?: string
          currency?: string | null
          event_type: string
          id?: string
          ip_address?: string | null
          metadata?: Json | null
          revenue_amount?: number | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          article_id?: string | null
          created_at?: string
          currency?: string | null
          event_type?: string
          id?: string
          ip_address?: string | null
          metadata?: Json | null
          revenue_amount?: number | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      newsletter_preferences: {
        Row: {
          active: boolean
          categories: string[] | null
          created_at: string
          email: string
          frequency: string
          id: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          categories?: string[] | null
          created_at?: string
          email: string
          frequency?: string
          id?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          active?: boolean
          categories?: string[] | null
          created_at?: string
          email?: string
          frequency?: string
          id?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      newsletter_subscribers: {
        Row: {
          email: string
          id: string
          is_active: boolean
          subscribed_at: string
        }
        ComputedFields: never
        Insert: {
          email: string
          id?: string
          is_active?: boolean
          subscribed_at?: string
        }
        Update: {
          email?: string
          id?: string
          is_active?: boolean
          subscribed_at?: string
        }
        Relationships: []
      }
      photo_stories: {
        Row: {
          alt_text: string
          author_id: string | null
          caption: string | null
          created_at: string
          id: string
          media_url: string
          publish_at: string | null
          slug: string
          status: string
          theme: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          alt_text: string
          author_id?: string | null
          caption?: string | null
          created_at?: string
          id?: string
          media_url: string
          publish_at?: string | null
          slug: string
          status?: string
          theme?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          alt_text?: string
          author_id?: string | null
          caption?: string | null
          created_at?: string
          id?: string
          media_url?: string
          publish_at?: string | null
          slug?: string
          status?: string
          theme?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      private_jobs: {
        Row: {
          applies_count: number | null
          apply_url: string
          author_id: string | null
          company: string
          created_at: string | null
          description: string
          experience: string
          id: string
          is_new: boolean | null
          is_published: boolean | null
          job_type: string
          linkedin_post_urn: string | null
          location: string
          logo: string | null
          posted_at: string | null
          posted_to_linkedin_at: string | null
          posted_to_twitter_at: string | null
          recommended_score: number | null
          salary: string
          short_description: string
          slug: string
          source: string | null
          tags: string[] | null
          title: string
          twitter_post_id: string | null
          updated_at: string | null
          views_count: number | null
        }
        ComputedFields: never
        Insert: {
          applies_count?: number | null
          apply_url: string
          author_id?: string | null
          company: string
          created_at?: string | null
          description: string
          experience: string
          id?: string
          is_new?: boolean | null
          is_published?: boolean | null
          job_type: string
          linkedin_post_urn?: string | null
          location: string
          logo?: string | null
          posted_at?: string | null
          posted_to_linkedin_at?: string | null
          posted_to_twitter_at?: string | null
          recommended_score?: number | null
          salary: string
          short_description: string
          slug: string
          source?: string | null
          tags?: string[] | null
          title: string
          twitter_post_id?: string | null
          updated_at?: string | null
          views_count?: number | null
        }
        Update: {
          applies_count?: number | null
          apply_url?: string
          author_id?: string | null
          company?: string
          created_at?: string | null
          description?: string
          experience?: string
          id?: string
          is_new?: boolean | null
          is_published?: boolean | null
          job_type?: string
          linkedin_post_urn?: string | null
          location?: string
          logo?: string | null
          posted_at?: string | null
          posted_to_linkedin_at?: string | null
          posted_to_twitter_at?: string | null
          recommended_score?: number | null
          salary?: string
          short_description?: string
          slug?: string
          source?: string | null
          tags?: string[] | null
          title?: string
          twitter_post_id?: string | null
          updated_at?: string | null
          views_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "private_jobs_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "private_jobs_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          author_bio: string | null
          author_image_url: string | null
          avatar_url: string | null
          bio: string | null
          bonus_ai_credits: number
          created_at: string
          daily_free_queries_used: number
          email: string | null
          free_queries_reset_on: string
          full_name: string | null
          id: string
          is_premium: boolean
          job_title: string | null
          linkedin_url: string | null
          role: string | null
          selected_exam: string
          updated_at: string
          username: string
        }
        ComputedFields: never
        Insert: {
          author_bio?: string | null
          author_image_url?: string | null
          avatar_url?: string | null
          bio?: string | null
          bonus_ai_credits?: number
          created_at?: string
          daily_free_queries_used?: number
          email?: string | null
          free_queries_reset_on?: string
          full_name?: string | null
          id: string
          is_premium?: boolean
          job_title?: string | null
          linkedin_url?: string | null
          role?: string | null
          selected_exam?: string
          updated_at?: string
          username: string
        }
        Update: {
          author_bio?: string | null
          author_image_url?: string | null
          avatar_url?: string | null
          bio?: string | null
          bonus_ai_credits?: number
          created_at?: string
          daily_free_queries_used?: number
          email?: string | null
          free_queries_reset_on?: string
          full_name?: string | null
          id?: string
          is_premium?: boolean
          job_title?: string | null
          linkedin_url?: string | null
          role?: string | null
          selected_exam?: string
          updated_at?: string
          username?: string
        }
        Relationships: []
      }
      push_analytics: {
        Row: {
          clicks: number
          created_at: string
          ctr: number
          date: string
          delivered: number
          id: string
          subscribers: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          clicks?: number
          created_at?: string
          ctr?: number
          date: string
          delivered?: number
          id?: string
          subscribers?: number
          updated_at?: string
        }
        Update: {
          clicks?: number
          created_at?: string
          ctr?: number
          date?: string
          delivered?: number
          id?: string
          subscribers?: number
          updated_at?: string
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          user_id?: string | null
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          user_id?: string | null
        }
        Relationships: []
      }
      pyq_bookmarks: {
        Row: {
          created_at: string
          id: string
          question_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          question_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          question_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pyq_bookmarks_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "pyq_questions"
            referencedColumns: ["id"]
          },
        ]
      }
      pyq_questions: {
        Row: {
          chapter_id: string
          correct_option: string
          created_at: string
          difficulty: string
          exam_year: number | null
          id: string
          knowledge_question_id: string | null
          language: string
          options_json: NonNullable<Json>
          origin: string
          question_latex: string
          solution_latex: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          chapter_id: string
          correct_option: string
          created_at?: string
          difficulty?: string
          exam_year?: number | null
          id?: string
          knowledge_question_id?: string | null
          language?: string
          options_json?: NonNullable<Json>
          origin?: string
          question_latex: string
          solution_latex?: string | null
          updated_at?: string
        }
        Update: {
          chapter_id?: string
          correct_option?: string
          created_at?: string
          difficulty?: string
          exam_year?: number | null
          id?: string
          knowledge_question_id?: string | null
          language?: string
          options_json?: NonNullable<Json>
          origin?: string
          question_latex?: string
          solution_latex?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pyq_questions_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters_and_topics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pyq_questions_knowledge_question_id_fkey"
            columns: ["knowledge_question_id"]
            isOneToOne: false
            referencedRelation: "knowledge_questions"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_jobs: {
        Row: {
          id: string
          job_id: string | null
          saved_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string
          job_id?: string | null
          saved_at?: string | null
          user_id?: string | null
        }
        Update: {
          id?: string
          job_id?: string | null
          saved_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "saved_jobs_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "private_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      school_resource_clicks: {
        Row: {
          action: string
          created_at: string
          id: string
          resource_id: string
          source_path: string | null
        }
        ComputedFields: never
        Insert: {
          action?: string
          created_at?: string
          id?: string
          resource_id: string
          source_path?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          id?: string
          resource_id?: string
          source_path?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "school_resource_clicks_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "school_resources"
            referencedColumns: ["id"]
          },
        ]
      }
      school_resource_queue: {
        Row: {
          class_level: number
          created_at: string
          error: string | null
          id: string
          priority: number
          resource_id: string | null
          resource_type: string
          status: string
          subject: string
          topic: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          class_level: number
          created_at?: string
          error?: string | null
          id?: string
          priority?: number
          resource_id?: string | null
          resource_type?: string
          status?: string
          subject: string
          topic: string
          updated_at?: string
        }
        Update: {
          class_level?: number
          created_at?: string
          error?: string | null
          id?: string
          priority?: number
          resource_id?: string | null
          resource_type?: string
          status?: string
          subject?: string
          topic?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "school_resource_queue_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "school_resources"
            referencedColumns: ["id"]
          },
        ]
      }
      school_resources: {
        Row: {
          affiliate_partner: string | null
          affiliate_url: string | null
          audience: string
          auto_generated: boolean
          board: string
          class_level: number
          click_count: number
          content_html: string | null
          created_at: string
          description: string | null
          file_url: string | null
          id: string
          image_url: string | null
          is_featured: boolean
          is_published: boolean
          price_inr: number
          resource_type: string
          slug: string
          sort_order: number
          subject: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          affiliate_partner?: string | null
          affiliate_url?: string | null
          audience?: string
          auto_generated?: boolean
          board?: string
          class_level: number
          click_count?: number
          content_html?: string | null
          created_at?: string
          description?: string | null
          file_url?: string | null
          id?: string
          image_url?: string | null
          is_featured?: boolean
          is_published?: boolean
          price_inr?: number
          resource_type?: string
          slug: string
          sort_order?: number
          subject?: string
          title: string
          updated_at?: string
        }
        Update: {
          affiliate_partner?: string | null
          affiliate_url?: string | null
          audience?: string
          auto_generated?: boolean
          board?: string
          class_level?: number
          click_count?: number
          content_html?: string | null
          created_at?: string
          description?: string | null
          file_url?: string | null
          id?: string
          image_url?: string | null
          is_featured?: boolean
          is_published?: boolean
          price_inr?: number
          resource_type?: string
          slug?: string
          sort_order?: number
          subject?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      security_audit_log: {
        Row: {
          action: string
          created_at: string | null
          id: string
          ip_address: unknown
          resource: string | null
          user_agent: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string | null
          id?: string
          ip_address?: unknown
          resource?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string | null
          id?: string
          ip_address?: unknown
          resource?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      semantic_cache: {
        Row: {
          created_at: string
          id: string
          query_text: string
          response_text: string
          sources: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          query_text: string
          response_text: string
          sources?: NonNullable<Json>
        }
        Update: {
          created_at?: string
          id?: string
          query_text?: string
          response_text?: string
          sources?: NonNullable<Json>
        }
        Relationships: []
      }
      seo_audit_reports: {
        Row: {
          ai_detection_accuracy: number | null
          audit_completed_at: string | null
          audit_started_at: string
          audit_status: string
          auto_fix_success_rate: number | null
          average_fix_time_seconds: number | null
          created_at: string
          critical_issues: number
          error_details: string | null
          id: string
          info_issues: number
          issues_auto_fixed: number
          issues_remaining: number
          reindex_success_rate: number | null
          total_articles_scanned: number
          total_issues_found: number
          updated_at: string
          warning_issues: number
        }
        ComputedFields: never
        Insert: {
          ai_detection_accuracy?: number | null
          audit_completed_at?: string | null
          audit_started_at?: string
          audit_status?: string
          auto_fix_success_rate?: number | null
          average_fix_time_seconds?: number | null
          created_at?: string
          critical_issues?: number
          error_details?: string | null
          id?: string
          info_issues?: number
          issues_auto_fixed?: number
          issues_remaining?: number
          reindex_success_rate?: number | null
          total_articles_scanned?: number
          total_issues_found?: number
          updated_at?: string
          warning_issues?: number
        }
        Update: {
          ai_detection_accuracy?: number | null
          audit_completed_at?: string | null
          audit_started_at?: string
          audit_status?: string
          auto_fix_success_rate?: number | null
          average_fix_time_seconds?: number | null
          created_at?: string
          critical_issues?: number
          error_details?: string | null
          id?: string
          info_issues?: number
          issues_auto_fixed?: number
          issues_remaining?: number
          reindex_success_rate?: number | null
          total_articles_scanned?: number
          total_issues_found?: number
          updated_at?: string
          warning_issues?: number
        }
        Relationships: []
      }
      seo_autofix_verification: {
        Row: {
          article_id: string | null
          created_at: string
          fix_action: string
          fix_applied_at: string
          gsc_status: string | null
          id: string
          internal_status: string
          issue_type: string
          last_error: string | null
          recheck_notes: string | null
          rechecked_at: string | null
          retry_count: number | null
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          article_id?: string | null
          created_at?: string
          fix_action: string
          fix_applied_at?: string
          gsc_status?: string | null
          id?: string
          internal_status?: string
          issue_type: string
          last_error?: string | null
          recheck_notes?: string | null
          rechecked_at?: string | null
          retry_count?: number | null
          updated_at?: string
          url: string
        }
        Update: {
          article_id?: string | null
          created_at?: string
          fix_action?: string
          fix_applied_at?: string
          gsc_status?: string | null
          id?: string
          internal_status?: string
          issue_type?: string
          last_error?: string | null
          recheck_notes?: string | null
          rechecked_at?: string | null
          retry_count?: number | null
          updated_at?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "seo_autofix_verification_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
        ]
      }
      seo_automation_logs: {
        Row: {
          action_type: string
          article_id: string | null
          created_at: string | null
          error_message: string | null
          id: string
          retry_count: number | null
          service_name: string
          status: string
        }
        ComputedFields: never
        Insert: {
          action_type: string
          article_id?: string | null
          created_at?: string | null
          error_message?: string | null
          id?: string
          retry_count?: number | null
          service_name: string
          status: string
        }
        Update: {
          action_type?: string
          article_id?: string | null
          created_at?: string | null
          error_message?: string | null
          id?: string
          retry_count?: number | null
          service_name?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "seo_automation_logs_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
        ]
      }
      seo_health_log: {
        Row: {
          article_id: string | null
          auto_fix_attempted: boolean | null
          created_at: string
          detected_at: string
          id: string
          issue_type: string
          notes: string | null
          resolution_status: string | null
          severity: string | null
          status: string
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          article_id?: string | null
          auto_fix_attempted?: boolean | null
          created_at?: string
          detected_at?: string
          id?: string
          issue_type: string
          notes?: string | null
          resolution_status?: string | null
          severity?: string | null
          status?: string
          updated_at?: string
          url: string
        }
        Update: {
          article_id?: string | null
          auto_fix_attempted?: boolean | null
          created_at?: string
          detected_at?: string
          id?: string
          issue_type?: string
          notes?: string | null
          resolution_status?: string | null
          severity?: string | null
          status?: string
          updated_at?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "seo_health_log_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
        ]
      }
      seo_topic_clusters: {
        Row: {
          category_ids: string[]
          cluster_key: string
          created_at: string
          enabled: boolean
          id: string
          keywords: string[]
          label: string
          priority: number
          silo: string
          slug_prefixes: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category_ids?: string[]
          cluster_key: string
          created_at?: string
          enabled?: boolean
          id?: string
          keywords?: string[]
          label: string
          priority?: number
          silo?: string
          slug_prefixes?: string[]
          updated_at?: string
        }
        Update: {
          category_ids?: string[]
          cluster_key?: string
          created_at?: string
          enabled?: boolean
          id?: string
          keywords?: string[]
          label?: string
          priority?: number
          silo?: string
          slug_prefixes?: string[]
          updated_at?: string
        }
        Relationships: []
      }
      seo_url_index_status: {
        Row: {
          action_at: string | null
          action_taken: string | null
          article_id: string | null
          checked_at: string | null
          clicks_28d: number
          coverage_state: string | null
          created_at: string
          google_canonical: string | null
          http_status: number | null
          id: string
          impressions_28d: number
          index_status: string
          indexing_state: string | null
          last_crawl_time: string | null
          last_pushed_at: string | null
          page_fetch_state: string | null
          page_kind: string
          priority_score: number
          raw: Json | null
          robots_txt_state: string | null
          slug: string | null
          source_updated_at: string | null
          state: string
          url: string
          user_canonical: string | null
          verdict: string | null
        }
        ComputedFields: never
        Insert: {
          action_at?: string | null
          action_taken?: string | null
          article_id?: string | null
          checked_at?: string | null
          clicks_28d?: number
          coverage_state?: string | null
          created_at?: string
          google_canonical?: string | null
          http_status?: number | null
          id?: string
          impressions_28d?: number
          index_status?: string
          indexing_state?: string | null
          last_crawl_time?: string | null
          last_pushed_at?: string | null
          page_fetch_state?: string | null
          page_kind?: string
          priority_score?: number
          raw?: Json | null
          robots_txt_state?: string | null
          slug?: string | null
          source_updated_at?: string | null
          state?: string
          url: string
          user_canonical?: string | null
          verdict?: string | null
        }
        Update: {
          action_at?: string | null
          action_taken?: string | null
          article_id?: string | null
          checked_at?: string | null
          clicks_28d?: number
          coverage_state?: string | null
          created_at?: string
          google_canonical?: string | null
          http_status?: number | null
          id?: string
          impressions_28d?: number
          index_status?: string
          indexing_state?: string | null
          last_crawl_time?: string | null
          last_pushed_at?: string | null
          page_fetch_state?: string | null
          page_kind?: string
          priority_score?: number
          raw?: Json | null
          robots_txt_state?: string | null
          slug?: string | null
          source_updated_at?: string | null
          state?: string
          url?: string
          user_canonical?: string | null
          verdict?: string | null
        }
        Relationships: []
      }
      tech_cluster_queries: {
        Row: {
          article_id: string | null
          authority_angle: string | null
          category_slug: string | null
          cluster: string
          content_format: string
          created_at: string
          drafted_at: string | null
          hub: string
          id: string
          last_error: string | null
          last_reviewed: string | null
          parent_query: string | null
          phase: number
          published_at: string | null
          query_code: string
          review_cycle: string | null
          role: string
          search_intent: string | null
          status: string
          sub_cluster: string | null
          target_query: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          article_id?: string | null
          authority_angle?: string | null
          category_slug?: string | null
          cluster: string
          content_format: string
          created_at?: string
          drafted_at?: string | null
          hub: string
          id?: string
          last_error?: string | null
          last_reviewed?: string | null
          parent_query?: string | null
          phase: number
          published_at?: string | null
          query_code: string
          review_cycle?: string | null
          role: string
          search_intent?: string | null
          status?: string
          sub_cluster?: string | null
          target_query: string
          updated_at?: string
        }
        Update: {
          article_id?: string | null
          authority_angle?: string | null
          category_slug?: string | null
          cluster?: string
          content_format?: string
          created_at?: string
          drafted_at?: string | null
          hub?: string
          id?: string
          last_error?: string | null
          last_reviewed?: string | null
          parent_query?: string | null
          phase?: number
          published_at?: string | null
          query_code?: string
          review_cycle?: string | null
          role?: string
          search_intent?: string | null
          status?: string
          sub_cluster?: string | null
          target_query?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tech_cluster_queries_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
        ]
      }
      telegram_channel_posts: {
        Row: {
          ai_error: string | null
          ai_kind: string | null
          ai_metadata: NonNullable<Json>
          ai_status: string
          ai_summary: string | null
          ai_title: string | null
          article_id: string | null
          bot_message_id: number | null
          chat_id: number
          chat_title: string | null
          chat_username: string | null
          created_at: string
          draft_id: string | null
          draft_ids: string[] | null
          draft_table: string | null
          id: string
          media_file_id: string | null
          media_type: string | null
          media_url: string | null
          message_id: number
          posted_at: string | null
          processed_at: string | null
          raw_update: NonNullable<Json>
          status: string
          text: string | null
          update_id: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ai_error?: string | null
          ai_kind?: string | null
          ai_metadata?: NonNullable<Json>
          ai_status?: string
          ai_summary?: string | null
          ai_title?: string | null
          article_id?: string | null
          bot_message_id?: number | null
          chat_id: number
          chat_title?: string | null
          chat_username?: string | null
          created_at?: string
          draft_id?: string | null
          draft_ids?: string[] | null
          draft_table?: string | null
          id?: string
          media_file_id?: string | null
          media_type?: string | null
          media_url?: string | null
          message_id: number
          posted_at?: string | null
          processed_at?: string | null
          raw_update: NonNullable<Json>
          status?: string
          text?: string | null
          update_id: number
          updated_at?: string
        }
        Update: {
          ai_error?: string | null
          ai_kind?: string | null
          ai_metadata?: NonNullable<Json>
          ai_status?: string
          ai_summary?: string | null
          ai_title?: string | null
          article_id?: string | null
          bot_message_id?: number | null
          chat_id?: number
          chat_title?: string | null
          chat_username?: string | null
          created_at?: string
          draft_id?: string | null
          draft_ids?: string[] | null
          draft_table?: string | null
          id?: string
          media_file_id?: string | null
          media_type?: string | null
          media_url?: string | null
          message_id?: number
          posted_at?: string | null
          processed_at?: string | null
          raw_update?: NonNullable<Json>
          status?: string
          text?: string | null
          update_id?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "telegram_channel_posts_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
        ]
      }
      twitter_post_log: {
        Row: {
          caption: string | null
          created_at: string
          error: string | null
          hashtags: string[] | null
          id: string
          job_id: string | null
          status: string
          tweet_id: string | null
        }
        ComputedFields: never
        Insert: {
          caption?: string | null
          created_at?: string
          error?: string | null
          hashtags?: string[] | null
          id?: string
          job_id?: string | null
          status?: string
          tweet_id?: string | null
        }
        Update: {
          caption?: string | null
          created_at?: string
          error?: string | null
          hashtags?: string[] | null
          id?: string
          job_id?: string | null
          status?: string
          tweet_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "twitter_post_log_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "private_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      upsc_article_notes: {
        Row: {
          article_id: string
          created_at: string | null
          exam_tips: string[] | null
          generated_by: string | null
          id: string
          important_terms: Json | null
          is_published: boolean | null
          key_points: string[] | null
          mnemonics: string[] | null
          reading_time: number | null
          related_topics: string[] | null
          subject: string
          summary: string | null
          title: string
          topic: string | null
          updated_at: string | null
          word_count: number | null
        }
        ComputedFields: never
        Insert: {
          article_id: string
          created_at?: string | null
          exam_tips?: string[] | null
          generated_by?: string | null
          id?: string
          important_terms?: Json | null
          is_published?: boolean | null
          key_points?: string[] | null
          mnemonics?: string[] | null
          reading_time?: number | null
          related_topics?: string[] | null
          subject: string
          summary?: string | null
          title: string
          topic?: string | null
          updated_at?: string | null
          word_count?: number | null
        }
        Update: {
          article_id?: string
          created_at?: string | null
          exam_tips?: string[] | null
          generated_by?: string | null
          id?: string
          important_terms?: Json | null
          is_published?: boolean | null
          key_points?: string[] | null
          mnemonics?: string[] | null
          reading_time?: number | null
          related_topics?: string[] | null
          subject?: string
          summary?: string | null
          title?: string
          topic?: string | null
          updated_at?: string | null
          word_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "upsc_article_notes_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: true
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
        ]
      }
      upsc_badges: {
        Row: {
          created_at: string | null
          criteria: Json | null
          description: string | null
          icon: string
          id: string
          name: string
          xp_required: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          criteria?: Json | null
          description?: string | null
          icon: string
          id?: string
          name: string
          xp_required?: number | null
        }
        Update: {
          created_at?: string | null
          criteria?: Json | null
          description?: string | null
          icon?: string
          id?: string
          name?: string
          xp_required?: number | null
        }
        Relationships: []
      }
      upsc_bookmarks: {
        Row: {
          article_id: string
          created_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          article_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          article_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "upsc_bookmarks_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
        ]
      }
      upsc_flashcard_progress: {
        Row: {
          created_at: string
          flashcard_id: string
          id: string
          last_reviewed: string | null
          mastery_level: number | null
          review_count: number | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          flashcard_id: string
          id?: string
          last_reviewed?: string | null
          mastery_level?: number | null
          review_count?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          flashcard_id?: string
          id?: string
          last_reviewed?: string | null
          mastery_level?: number | null
          review_count?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "upsc_flashcard_progress_flashcard_id_fkey"
            columns: ["flashcard_id"]
            isOneToOne: false
            referencedRelation: "upsc_flashcards"
            referencedColumns: ["id"]
          },
        ]
      }
      upsc_flashcards: {
        Row: {
          article_id: string | null
          back_content: string
          created_at: string
          difficulty: string | null
          front_content: string
          generated_by: string | null
          id: string
          is_published: boolean | null
          source_type: string | null
          subject: string
          title: string
          topic: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          article_id?: string | null
          back_content: string
          created_at?: string
          difficulty?: string | null
          front_content: string
          generated_by?: string | null
          id?: string
          is_published?: boolean | null
          source_type?: string | null
          subject: string
          title: string
          topic?: string | null
          updated_at?: string
        }
        Update: {
          article_id?: string | null
          back_content?: string
          created_at?: string
          difficulty?: string | null
          front_content?: string
          generated_by?: string | null
          id?: string
          is_published?: boolean | null
          source_type?: string | null
          subject?: string
          title?: string
          topic?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "upsc_flashcards_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
        ]
      }
      upsc_notes: {
        Row: {
          created_at: string
          description: string | null
          download_count: number | null
          file_size: number | null
          file_url: string
          id: string
          is_published: boolean | null
          subject: string
          title: string
          topic: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          download_count?: number | null
          file_size?: number | null
          file_url: string
          id?: string
          is_published?: boolean | null
          subject: string
          title: string
          topic?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          download_count?: number | null
          file_size?: number | null
          file_url?: string
          id?: string
          is_published?: boolean | null
          subject?: string
          title?: string
          topic?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      upsc_pyq_attempts: {
        Row: {
          attempted_at: string
          id: string
          is_correct: boolean | null
          question_id: string
          selected_answer: string | null
          time_spent_seconds: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attempted_at?: string
          id?: string
          is_correct?: boolean | null
          question_id: string
          selected_answer?: string | null
          time_spent_seconds?: number | null
          user_id: string
        }
        Update: {
          attempted_at?: string
          id?: string
          is_correct?: boolean | null
          question_id?: string
          selected_answer?: string | null
          time_spent_seconds?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "upsc_pyq_attempts_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "upsc_pyq_questions"
            referencedColumns: ["id"]
          },
        ]
      }
      upsc_pyq_questions: {
        Row: {
          additional_media: Json | null
          article_id: string | null
          correct_answer: string | null
          created_at: string
          difficulty: string | null
          exam_name: string | null
          explanation: string | null
          id: string
          is_published: boolean | null
          options: NonNullable<Json>
          passage: string | null
          question_number: number
          question_text: string
          question_type: string
          section_title: string
          subject: string | null
          topic: string | null
          updated_at: string
          year: number | null
        }
        ComputedFields: never
        Insert: {
          additional_media?: Json | null
          article_id?: string | null
          correct_answer?: string | null
          created_at?: string
          difficulty?: string | null
          exam_name?: string | null
          explanation?: string | null
          id?: string
          is_published?: boolean | null
          options?: NonNullable<Json>
          passage?: string | null
          question_number?: number
          question_text: string
          question_type?: string
          section_title?: string
          subject?: string | null
          topic?: string | null
          updated_at?: string
          year?: number | null
        }
        Update: {
          additional_media?: Json | null
          article_id?: string | null
          correct_answer?: string | null
          created_at?: string
          difficulty?: string | null
          exam_name?: string | null
          explanation?: string | null
          id?: string
          is_published?: boolean | null
          options?: NonNullable<Json>
          passage?: string | null
          question_number?: number
          question_text?: string
          question_type?: string
          section_title?: string
          subject?: string | null
          topic?: string | null
          updated_at?: string
          year?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "upsc_pyq_questions_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
        ]
      }
      upsc_quiz_attempts: {
        Row: {
          answers: Json | null
          attempted: number
          completed_at: string | null
          correct: number
          created_at: string
          id: string
          incorrect: number
          is_completed: boolean | null
          max_score: number
          percentage: number
          quiz_id: string
          score: number
          skipped: number
          started_at: string
          time_taken_seconds: number | null
          total_questions: number
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          answers?: Json | null
          attempted?: number
          completed_at?: string | null
          correct?: number
          created_at?: string
          id?: string
          incorrect?: number
          is_completed?: boolean | null
          max_score?: number
          percentage?: number
          quiz_id: string
          score?: number
          skipped?: number
          started_at?: string
          time_taken_seconds?: number | null
          total_questions?: number
          user_id?: string | null
        }
        Update: {
          answers?: Json | null
          attempted?: number
          completed_at?: string | null
          correct?: number
          created_at?: string
          id?: string
          incorrect?: number
          is_completed?: boolean | null
          max_score?: number
          percentage?: number
          quiz_id?: string
          score?: number
          skipped?: number
          started_at?: string
          time_taken_seconds?: number | null
          total_questions?: number
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "upsc_quiz_attempts_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "upsc_quizzes"
            referencedColumns: ["id"]
          },
        ]
      }
      upsc_quizzes: {
        Row: {
          attempt_count: number | null
          avg_score: number | null
          category: string
          created_at: string
          description: string | null
          difficulty: string
          duration_minutes: number
          id: string
          is_daily_quiz: boolean | null
          is_published: boolean | null
          negative_marking: number
          questions: NonNullable<Json>
          quiz_date: string | null
          subject: string | null
          title: string
          total_marks: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempt_count?: number | null
          avg_score?: number | null
          category?: string
          created_at?: string
          description?: string | null
          difficulty?: string
          duration_minutes?: number
          id?: string
          is_daily_quiz?: boolean | null
          is_published?: boolean | null
          negative_marking?: number
          questions?: NonNullable<Json>
          quiz_date?: string | null
          subject?: string | null
          title: string
          total_marks?: number
          updated_at?: string
        }
        Update: {
          attempt_count?: number | null
          avg_score?: number | null
          category?: string
          created_at?: string
          description?: string | null
          difficulty?: string
          duration_minutes?: number
          id?: string
          is_daily_quiz?: boolean | null
          is_published?: boolean | null
          negative_marking?: number
          questions?: NonNullable<Json>
          quiz_date?: string | null
          subject?: string | null
          title?: string
          total_marks?: number
          updated_at?: string
        }
        Relationships: []
      }
      upsc_study_streaks: {
        Row: {
          created_at: string | null
          current_streak: number | null
          id: string
          last_activity_date: string | null
          longest_streak: number | null
          total_xp: number | null
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          current_streak?: number | null
          id?: string
          last_activity_date?: string | null
          longest_streak?: number | null
          total_xp?: number | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          current_streak?: number | null
          id?: string
          last_activity_date?: string | null
          longest_streak?: number | null
          total_xp?: number | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      upsc_user_badges: {
        Row: {
          badge_id: string
          earned_at: string | null
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          badge_id: string
          earned_at?: string | null
          id?: string
          user_id: string
        }
        Update: {
          badge_id?: string
          earned_at?: string | null
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "upsc_user_badges_badge_id_fkey"
            columns: ["badge_id"]
            isOneToOne: false
            referencedRelation: "upsc_badges"
            referencedColumns: ["id"]
          },
        ]
      }
      upsc_user_progress: {
        Row: {
          article_id: string
          completed_at: string | null
          created_at: string
          id: string
          time_spent_seconds: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          article_id: string
          completed_at?: string | null
          created_at?: string
          id?: string
          time_spent_seconds?: number | null
          user_id: string
        }
        Update: {
          article_id?: string
          completed_at?: string | null
          created_at?: string
          id?: string
          time_spent_seconds?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "upsc_user_progress_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_analytics: {
        Row: {
          article_id: string | null
          browser: string | null
          click_target: string | null
          created_at: string
          device_type: string | null
          event_type: string
          id: string
          location_country: string | null
          metadata: Json | null
          page_url: string | null
          scroll_depth: number | null
          session_id: string | null
          time_spent: number | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          article_id?: string | null
          browser?: string | null
          click_target?: string | null
          created_at?: string
          device_type?: string | null
          event_type: string
          id?: string
          location_country?: string | null
          metadata?: Json | null
          page_url?: string | null
          scroll_depth?: number | null
          session_id?: string | null
          time_spent?: number | null
          user_id?: string | null
        }
        Update: {
          article_id?: string | null
          browser?: string | null
          click_target?: string | null
          created_at?: string
          device_type?: string | null
          event_type?: string
          id?: string
          location_country?: string | null
          metadata?: Json | null
          page_url?: string | null
          scroll_depth?: number | null
          session_id?: string | null
          time_spent?: number | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "user_analytics_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_learning_path_progress: {
        Row: {
          completed_at: string | null
          completed_steps: number[] | null
          current_step: number | null
          id: string
          learning_path_id: string
          started_at: string | null
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          completed_steps?: number[] | null
          current_step?: number | null
          id?: string
          learning_path_id: string
          started_at?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          completed_at?: string | null
          completed_steps?: number[] | null
          current_step?: number | null
          id?: string
          learning_path_id?: string
          started_at?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_learning_path_progress_learning_path_id_fkey"
            columns: ["learning_path_id"]
            isOneToOne: false
            referencedRelation: "web3_learning_paths"
            referencedColumns: ["id"]
          },
        ]
      }
      user_pdf_documents: {
        Row: {
          academic_year: string | null
          chapter_id: string | null
          chunks_count: number
          created_at: string
          description: string | null
          document_hash: string | null
          document_type: string | null
          drive_file_id: string | null
          drive_folder_path: string | null
          drive_web_link: string | null
          embedded_chunks_count: number
          exam_category_id: string | null
          extraction_tier: string | null
          file_name: string
          file_size: number | null
          id: string
          ingestion_mode: string | null
          language: string
          ownership_type: string
          page_count: number | null
          pages_with_text: number | null
          processing_completed_at: string | null
          processing_error: string | null
          processing_stage: string | null
          processing_started_at: string | null
          source_label: string | null
          status: string
          storage_path: string | null
          subject: string | null
          tenant_id: string | null
          title: string | null
          total_characters: number | null
          updated_at: string
          uploaded_by_admin: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          academic_year?: string | null
          chapter_id?: string | null
          chunks_count?: number
          created_at?: string
          description?: string | null
          document_hash?: string | null
          document_type?: string | null
          drive_file_id?: string | null
          drive_folder_path?: string | null
          drive_web_link?: string | null
          embedded_chunks_count?: number
          exam_category_id?: string | null
          extraction_tier?: string | null
          file_name: string
          file_size?: number | null
          id?: string
          ingestion_mode?: string | null
          language?: string
          ownership_type?: string
          page_count?: number | null
          pages_with_text?: number | null
          processing_completed_at?: string | null
          processing_error?: string | null
          processing_stage?: string | null
          processing_started_at?: string | null
          source_label?: string | null
          status?: string
          storage_path?: string | null
          subject?: string | null
          tenant_id?: string | null
          title?: string | null
          total_characters?: number | null
          updated_at?: string
          uploaded_by_admin?: string | null
          user_id: string
        }
        Update: {
          academic_year?: string | null
          chapter_id?: string | null
          chunks_count?: number
          created_at?: string
          description?: string | null
          document_hash?: string | null
          document_type?: string | null
          drive_file_id?: string | null
          drive_folder_path?: string | null
          drive_web_link?: string | null
          embedded_chunks_count?: number
          exam_category_id?: string | null
          extraction_tier?: string | null
          file_name?: string
          file_size?: number | null
          id?: string
          ingestion_mode?: string | null
          language?: string
          ownership_type?: string
          page_count?: number | null
          pages_with_text?: number | null
          processing_completed_at?: string | null
          processing_error?: string | null
          processing_stage?: string | null
          processing_started_at?: string | null
          source_label?: string | null
          status?: string
          storage_path?: string | null
          subject?: string | null
          tenant_id?: string | null
          title?: string | null
          total_characters?: number | null
          updated_at?: string
          uploaded_by_admin?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_pdf_documents_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters_and_topics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_pdf_documents_exam_category_id_fkey"
            columns: ["exam_category_id"]
            isOneToOne: false
            referencedRelation: "exam_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      user_preferences: {
        Row: {
          id: string
          ip_address: string | null
          last_updated: string
          preferred_categories: string[] | null
          preferred_tags: string[] | null
          reading_frequency: Json | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string
          ip_address?: string | null
          last_updated?: string
          preferred_categories?: string[] | null
          preferred_tags?: string[] | null
          reading_frequency?: Json | null
          user_id?: string | null
        }
        Update: {
          id?: string
          ip_address?: string | null
          last_updated?: string
          preferred_categories?: string[] | null
          preferred_tags?: string[] | null
          reading_frequency?: Json | null
          user_id?: string | null
        }
        Relationships: []
      }
      user_reading_history: {
        Row: {
          article_id: string
          id: string
          ip_address: string | null
          read_at: string
          read_percentage: number | null
          reading_duration: number | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          article_id: string
          id?: string
          ip_address?: string | null
          read_at?: string
          read_percentage?: number | null
          reading_duration?: number | null
          user_id?: string | null
        }
        Update: {
          article_id?: string
          id?: string
          ip_address?: string | null
          read_at?: string
          read_percentage?: number | null
          reading_duration?: number | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "user_reading_history_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_web3_badges: {
        Row: {
          badge_id: string
          earned_at: string | null
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          badge_id: string
          earned_at?: string | null
          id?: string
          user_id: string
        }
        Update: {
          badge_id?: string
          earned_at?: string | null
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_web3_badges_badge_id_fkey"
            columns: ["badge_id"]
            isOneToOne: false
            referencedRelation: "web3_badges"
            referencedColumns: ["id"]
          },
        ]
      }
      vapid_config: {
        Row: {
          created_at: string
          id: string
          private_key: string
          public_key: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          private_key: string
          public_key: string
        }
        Update: {
          created_at?: string
          id?: string
          private_key?: string
          public_key?: string
        }
        Relationships: []
      }
      visual_stories: {
        Row: {
          author_id: string | null
          cover_image_url: string
          created_at: string
          excerpt: string | null
          id: string
          publish_at: string | null
          slug: string
          status: string
          tags: string[] | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          cover_image_url: string
          created_at?: string
          excerpt?: string | null
          id?: string
          publish_at?: string | null
          slug: string
          status?: string
          tags?: string[] | null
          title: string
          updated_at?: string
        }
        Update: {
          author_id?: string | null
          cover_image_url?: string
          created_at?: string
          excerpt?: string | null
          id?: string
          publish_at?: string | null
          slug?: string
          status?: string
          tags?: string[] | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      visual_story_slides: {
        Row: {
          alt_text: string
          animation: string | null
          caption: string | null
          created_at: string
          duration_seconds: number | null
          id: string
          media_url: string
          position: number
          story_id: string
          type: string
        }
        ComputedFields: never
        Insert: {
          alt_text: string
          animation?: string | null
          caption?: string | null
          created_at?: string
          duration_seconds?: number | null
          id?: string
          media_url: string
          position: number
          story_id: string
          type?: string
        }
        Update: {
          alt_text?: string
          animation?: string | null
          caption?: string | null
          created_at?: string
          duration_seconds?: number | null
          id?: string
          media_url?: string
          position?: number
          story_id?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "visual_story_slides_story_id_fkey"
            columns: ["story_id"]
            isOneToOne: false
            referencedRelation: "visual_stories"
            referencedColumns: ["id"]
          },
        ]
      }
      web_stories: {
        Row: {
          ai_confidence_score: number | null
          auto_generated: boolean | null
          avg_time_spent: number | null
          canonical_url: string | null
          category: string
          completion_rate: number | null
          created_at: string
          description: string | null
          featured_image: string | null
          generation_source: string | null
          id: string
          published_at: string | null
          scheduled_publish_at: string | null
          slides: NonNullable<Json>
          slug: string
          source_article_id: string | null
          status: string
          title: string
          updated_at: string
          user_id: string | null
          views_count: number | null
        }
        ComputedFields: never
        Insert: {
          ai_confidence_score?: number | null
          auto_generated?: boolean | null
          avg_time_spent?: number | null
          canonical_url?: string | null
          category: string
          completion_rate?: number | null
          created_at?: string
          description?: string | null
          featured_image?: string | null
          generation_source?: string | null
          id?: string
          published_at?: string | null
          scheduled_publish_at?: string | null
          slides?: NonNullable<Json>
          slug: string
          source_article_id?: string | null
          status?: string
          title: string
          updated_at?: string
          user_id?: string | null
          views_count?: number | null
        }
        Update: {
          ai_confidence_score?: number | null
          auto_generated?: boolean | null
          avg_time_spent?: number | null
          canonical_url?: string | null
          category?: string
          completion_rate?: number | null
          created_at?: string
          description?: string | null
          featured_image?: string | null
          generation_source?: string | null
          id?: string
          published_at?: string | null
          scheduled_publish_at?: string | null
          slides?: NonNullable<Json>
          slug?: string
          source_article_id?: string | null
          status?: string
          title?: string
          updated_at?: string
          user_id?: string | null
          views_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "web_stories_source_article_id_fkey"
            columns: ["source_article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
        ]
      }
      web_stories_analytics: {
        Row: {
          browser: string | null
          created_at: string
          device_type: string | null
          event_type: string
          id: string
          ip_address: string | null
          session_id: string | null
          slide_index: number | null
          story_id: string
          time_spent: number | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          browser?: string | null
          created_at?: string
          device_type?: string | null
          event_type: string
          id?: string
          ip_address?: string | null
          session_id?: string | null
          slide_index?: number | null
          story_id: string
          time_spent?: number | null
          user_id?: string | null
        }
        Update: {
          browser?: string | null
          created_at?: string
          device_type?: string | null
          event_type?: string
          id?: string
          ip_address?: string | null
          session_id?: string | null
          slide_index?: number | null
          story_id?: string
          time_spent?: number | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "web_stories_analytics_story_id_fkey"
            columns: ["story_id"]
            isOneToOne: false
            referencedRelation: "web_stories"
            referencedColumns: ["id"]
          },
        ]
      }
      web_stories_config: {
        Row: {
          created_at: string
          default_category: string | null
          google_analytics_id: string | null
          id: string
          publisher_logo_height: number
          publisher_logo_url: string
          publisher_logo_width: number
          publisher_name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          default_category?: string | null
          google_analytics_id?: string | null
          id?: string
          publisher_logo_height?: number
          publisher_logo_url?: string
          publisher_logo_width?: number
          publisher_name?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          default_category?: string | null
          google_analytics_id?: string | null
          id?: string
          publisher_logo_height?: number
          publisher_logo_url?: string
          publisher_logo_width?: number
          publisher_name?: string
          updated_at?: string
        }
        Relationships: []
      }
      web_stories_queue: {
        Row: {
          auto_publish: boolean | null
          created_at: string | null
          id: string
          notes: string | null
          priority: number | null
          published_at: string | null
          review_status: string | null
          scheduled_at: string
          story_id: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          auto_publish?: boolean | null
          created_at?: string | null
          id?: string
          notes?: string | null
          priority?: number | null
          published_at?: string | null
          review_status?: string | null
          scheduled_at: string
          story_id: string
          updated_at?: string | null
        }
        Update: {
          auto_publish?: boolean | null
          created_at?: string | null
          id?: string
          notes?: string | null
          priority?: number | null
          published_at?: string | null
          review_status?: string | null
          scheduled_at?: string
          story_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "web_stories_queue_story_id_fkey"
            columns: ["story_id"]
            isOneToOne: false
            referencedRelation: "web_stories"
            referencedColumns: ["id"]
          },
        ]
      }
      web_story_image_cache: {
        Row: {
          created_at: string | null
          id: string
          image_url: string
          last_used_at: string | null
          prompt_hash: string
          prompt_text: string
          usage_count: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          image_url: string
          last_used_at?: string | null
          prompt_hash: string
          prompt_text: string
          usage_count?: number | null
        }
        Update: {
          created_at?: string | null
          id?: string
          image_url?: string
          last_used_at?: string | null
          prompt_hash?: string
          prompt_text?: string
          usage_count?: number | null
        }
        Relationships: []
      }
      web3_article_progress: {
        Row: {
          article_id: string
          completed: boolean | null
          completed_at: string | null
          created_at: string | null
          id: string
          reading_time: number | null
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          article_id: string
          completed?: boolean | null
          completed_at?: string | null
          created_at?: string | null
          id?: string
          reading_time?: number | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          article_id?: string
          completed?: boolean | null
          completed_at?: string | null
          created_at?: string | null
          id?: string
          reading_time?: number | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "web3_article_progress_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
        ]
      }
      web3_badges: {
        Row: {
          category: string
          color: string | null
          created_at: string | null
          criteria: NonNullable<Json>
          description: string
          icon: string
          id: string
          name: string
          points: number | null
        }
        ComputedFields: never
        Insert: {
          category: string
          color?: string | null
          created_at?: string | null
          criteria: NonNullable<Json>
          description: string
          icon: string
          id?: string
          name: string
          points?: number | null
        }
        Update: {
          category?: string
          color?: string | null
          created_at?: string | null
          criteria?: NonNullable<Json>
          description?: string
          icon?: string
          id?: string
          name?: string
          points?: number | null
        }
        Relationships: []
      }
      web3_certificates: {
        Row: {
          certificate_data: NonNullable<Json>
          certificate_number: string
          created_at: string
          id: string
          issued_at: string
          learning_path_id: string
          updated_at: string
          user_id: string
          verification_code: string
        }
        ComputedFields: never
        Insert: {
          certificate_data: NonNullable<Json>
          certificate_number: string
          created_at?: string
          id?: string
          issued_at?: string
          learning_path_id: string
          updated_at?: string
          user_id: string
          verification_code: string
        }
        Update: {
          certificate_data?: NonNullable<Json>
          certificate_number?: string
          created_at?: string
          id?: string
          issued_at?: string
          learning_path_id?: string
          updated_at?: string
          user_id?: string
          verification_code?: string
        }
        Relationships: [
          {
            foreignKeyName: "web3_certificates_learning_path_id_fkey"
            columns: ["learning_path_id"]
            isOneToOne: false
            referencedRelation: "web3_learning_paths"
            referencedColumns: ["id"]
          },
        ]
      }
      web3_code_snippets: {
        Row: {
          code: string
          created_at: string
          description: string | null
          fork_count: number | null
          forked_from: string | null
          id: string
          is_public: boolean | null
          language: string | null
          slug: string
          title: string
          updated_at: string
          user_id: string | null
          view_count: number | null
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          description?: string | null
          fork_count?: number | null
          forked_from?: string | null
          id?: string
          is_public?: boolean | null
          language?: string | null
          slug: string
          title: string
          updated_at?: string
          user_id?: string | null
          view_count?: number | null
        }
        Update: {
          code?: string
          created_at?: string
          description?: string | null
          fork_count?: number | null
          forked_from?: string | null
          id?: string
          is_public?: boolean | null
          language?: string | null
          slug?: string
          title?: string
          updated_at?: string
          user_id?: string | null
          view_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "web3_code_snippets_forked_from_fkey"
            columns: ["forked_from"]
            isOneToOne: false
            referencedRelation: "web3_code_snippets"
            referencedColumns: ["id"]
          },
        ]
      }
      web3_learning_paths: {
        Row: {
          category_ids: string[]
          created_at: string | null
          description: string
          difficulty: string
          display_order: number | null
          duration: string | null
          icon: string | null
          id: string
          is_published: boolean | null
          slug: string | null
          steps: NonNullable<Json>
          title: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          category_ids: string[]
          created_at?: string | null
          description: string
          difficulty: string
          display_order?: number | null
          duration?: string | null
          icon?: string | null
          id?: string
          is_published?: boolean | null
          slug?: string | null
          steps: NonNullable<Json>
          title: string
          updated_at?: string | null
        }
        Update: {
          category_ids?: string[]
          created_at?: string | null
          description?: string
          difficulty?: string
          display_order?: number | null
          duration?: string | null
          icon?: string | null
          id?: string
          is_published?: boolean | null
          slug?: string | null
          steps?: NonNullable<Json>
          title?: string
          updated_at?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      public_comments: {
        Row: {
          article_id: string | null
          author_name: string | null
          content: string | null
          created_at: string | null
          id: string | null
          is_approved: boolean | null
          updated_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          article_id?: string | null
          author_name?: string | null
          content?: string | null
          created_at?: string | null
          id?: string | null
          is_approved?: boolean | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          article_id?: string | null
          author_name?: string | null
          content?: string | null
          created_at?: string | null
          id?: string | null
          is_approved?: boolean | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "comments_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
        ]
      }
      public_profiles: {
        Row: {
          author_bio: string | null
          author_image_url: string | null
          avatar_url: string | null
          created_at: string | null
          full_name: string | null
          id: string | null
          job_title: string | null
          linkedin_url: string | null
          updated_at: string | null
          username: string | null
        }
        ComputedFields: never
        Insert: {
          author_bio?: string | null
          author_image_url?: string | null
          avatar_url?: string | null
          created_at?: string | null
          full_name?: string | null
          id?: string | null
          job_title?: string | null
          linkedin_url?: string | null
          updated_at?: string | null
          username?: string | null
        }
        Update: {
          author_bio?: string | null
          author_image_url?: string | null
          avatar_url?: string | null
          created_at?: string | null
          full_name?: string | null
          id?: string | null
          job_title?: string | null
          linkedin_url?: string | null
          updated_at?: string | null
          username?: string | null
        }
        Relationships: []
      }
      vapid_public_keys: {
        Row: {
          created_at: string | null
          id: string | null
          public_key: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string | null
          public_key?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string | null
          public_key?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      acquire_exam_job_lease: {
        Args: { _job_key: string; _lease_seconds: number }
        Returns: boolean
      }
      calculate_seo_score: {
        Args: {
          article_content: string
          article_keywords: string[]
          article_meta_description: string
          article_meta_title: string
          article_title: string
        }
        Returns: number
      }
      can_manage_push_notifications: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      check_and_award_badges: {
        Args: { user_uuid: string }
        Returns: undefined
      }
      check_linkedin_cron_secret: {
        Args: { _candidate: string }
        Returns: boolean
      }
      generate_unique_username: {
        Args: { user_full_name: string; user_id: string }
        Returns: string
      }
      get_article_engagement: {
        Args: { article_uuid: string }
        Returns: {
          comments_count: number
          likes_count: number
          shares_count: number
        }[]
      }
      get_author_profile: {
        Args: { author_uuid: string }
        Returns: {
          author_bio: string
          author_image_url: string
          avatar_url: string
          full_name: string
          id: string
          job_title: string
          username: string
        }[]
      }
      get_connector_secrets: { Args: Record<PropertyKey, never>; Returns: Json }
      get_current_user_role: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_own_profile_email: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_public_comments: {
        Args: { article_uuid: string }
        Returns: {
          article_id: string
          author_name: string
          content: string
          created_at: string
          id: string
          updated_at: string
          user_id: string
        }[]
      }
      get_safe_author_profile: {
        Args: { author_uuid: string }
        Returns: {
          author_bio: string
          author_image_url: string
          avatar_url: string
          full_name: string
          id: string
          job_title: string
          username: string
        }[]
      }
      get_safe_comments: {
        Args: { article_uuid: string }
        Returns: {
          article_id: string
          author_name: string
          content: string
          created_at: string
          id: string
          updated_at: string
          user_id: string
        }[]
      }
      get_user_web3_stats: {
        Args: { user_uuid: string }
        Returns: {
          current_streak: number
          learning_paths_completed: number
          learning_paths_started: number
          total_badges: number
          total_completed: number
          total_points: number
        }[]
      }
      get_vapid_public_key: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      increment_image_cache_usage: {
        Args: { cache_id: string }
        Returns: undefined
      }
      increment_job_applies: { Args: { job_uuid: string }; Returns: undefined }
      increment_job_views: { Args: { job_uuid: string }; Returns: undefined }
      increment_note_download_count: {
        Args: { note_uuid: string }
        Returns: undefined
      }
      increment_snippet_fork_count: {
        Args: { snippet_uuid: string }
        Returns: undefined
      }
      increment_snippet_view_count: {
        Args: { snippet_uuid: string }
        Returns: undefined
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      log_security_event: {
        Args: { action_type: string; resource_name?: string }
        Returns: undefined
      }
      match_chapter_chunks: {
        Args: {
          filter_user?: string
          match_count?: number
          query_embedding: string
        }
        Returns: {
          content_chunk: string
          similarity: number
          source_label: string
        }[]
      }
      next_linkedin_author_article: {
        Args: { _author_id: string; _oldest?: boolean }
        Returns: {
          canonical_url: string
          content: string
          excerpt: string
          id: string
          meta_description: string
          slug: string
          title: string
        }[]
      }
      release_exam_job_lease: {
        Args: { _job_key: string; _result: Json }
        Returns: undefined
      }
      security_check_status: {
        Args: Record<PropertyKey, never>
        Returns: {
          description: string
          issue: string
          requires_manual_action: boolean
          status: string
        }[]
      }
      store_connector_secret: {
        Args: { _name: string; _value: string }
        Returns: undefined
      }
      validate_security_policies: {
        Args: Record<PropertyKey, never>
        Returns: {
          has_rls: boolean
          policy_count: number
          public_access: boolean
          table_name: string
        }[]
      }
      verify_article_maintenance_trigger: {
        Args: { candidate: string }
        Returns: boolean
      }
      verify_automation_secret: { Args: { _token: string }; Returns: boolean }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
