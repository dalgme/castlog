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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      client_review_links: {
        Row: {
          id: string
          tenant_id: string
          project_id: string
          list_id: string
          round: number
          token_hash: string
          password_hash: string
          expires_at: string
          revoked_at: string | null
          revoke_reason: string | null
          open_count: number
          last_opened_at: string | null
          failed_attempts: number
          locked_until: string | null
          created_by: string | null
          is_practice: boolean
          created_at: string
        }
        Insert: {
          id?: string
          tenant_id: string
          project_id: string
          list_id: string
          round?: number
          token_hash: string
          password_hash: string
          expires_at: string
          revoked_at?: string | null
          revoke_reason?: string | null
          open_count?: number
          last_opened_at?: string | null
          failed_attempts?: number
          locked_until?: string | null
          created_by?: string | null
          is_practice?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          tenant_id?: string
          project_id?: string
          list_id?: string
          round?: number
          token_hash?: string
          password_hash?: string
          expires_at?: string
          revoked_at?: string | null
          revoke_reason?: string | null
          open_count?: number
          last_opened_at?: string | null
          failed_attempts?: number
          locked_until?: string | null
          created_by?: string | null
          is_practice?: boolean
          created_at?: string
        }
        Relationships: []
      }
      client_review_responses: {
        Row: {
          id: string
          tenant_id: string
          project_id: string
          list_id: string
          link_id: string
          round: number
          respondent_name: string | null
          general_comment: string | null
          submitted_at: string
          ip_hash: string | null
        }
        Insert: {
          id?: string
          tenant_id: string
          project_id: string
          list_id: string
          link_id: string
          round?: number
          respondent_name?: string | null
          general_comment?: string | null
          submitted_at?: string
          ip_hash?: string | null
        }
        Update: {
          id?: string
          tenant_id?: string
          project_id?: string
          list_id?: string
          link_id?: string
          round?: number
          respondent_name?: string | null
          general_comment?: string | null
          submitted_at?: string
          ip_hash?: string | null
        }
        Relationships: []
      }
      client_review_response_items: {
        Row: {
          id: string
          tenant_id: string
          response_id: string
          entry_id: string
          opinion: string
          comment: string | null
        }
        Insert: {
          id?: string
          tenant_id: string
          response_id: string
          entry_id: string
          opinion: string
          comment?: string | null
        }
        Update: {
          id?: string
          tenant_id?: string
          response_id?: string
          entry_id?: string
          opinion?: string
          comment?: string | null
        }
        Relationships: []
      }
      candidate_lists: {
        Row: {
          id: string
          tenant_id: string
          project_id: string
          revision: number
          status: string
          title: string
          note: string | null
          created_by: string | null
          internal_requested_at: string | null
          internal_done_at: string | null
          is_practice: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          tenant_id: string
          project_id: string
          revision?: number
          status?: string
          title: string
          note?: string | null
          created_by?: string | null
          internal_requested_at?: string | null
          internal_done_at?: string | null
          is_practice?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          tenant_id?: string
          project_id?: string
          revision?: number
          status?: string
          title?: string
          note?: string | null
          created_by?: string | null
          internal_requested_at?: string | null
          internal_done_at?: string | null
          is_practice?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      candidate_list_entries: {
        Row: {
          id: string
          tenant_id: string
          list_id: string
          slot_id: string | null
          position_id: string | null
          expert_id: string
          rank: number
          code: string
          session_label: string
          role_label: string | null
          unit_fee_online: number | null
          unit_fee_offline: number | null
          total_fee_min: number | null
          total_fee_max: number | null
          memo_count: number
          created_at: string
        }
        Insert: {
          id?: string
          tenant_id: string
          list_id: string
          slot_id?: string | null
          position_id?: string | null
          expert_id: string
          rank?: number
          code: string
          session_label: string
          role_label?: string | null
          unit_fee_online?: number | null
          unit_fee_offline?: number | null
          total_fee_min?: number | null
          total_fee_max?: number | null
          memo_count?: number
          created_at?: string
        }
        Update: {
          id?: string
          tenant_id?: string
          list_id?: string
          slot_id?: string | null
          position_id?: string | null
          expert_id?: string
          rank?: number
          code?: string
          session_label?: string
          role_label?: string | null
          unit_fee_online?: number | null
          unit_fee_offline?: number | null
          total_fee_min?: number | null
          total_fee_max?: number | null
          memo_count?: number
          created_at?: string
        }
        Relationships: []
      }
      candidate_list_reviews: {
        Row: {
          id: string
          tenant_id: string
          list_id: string
          reviewer_user_id: string
          status: string
          requested_by: string | null
          requested_at: string
          done_at: string | null
        }
        Insert: {
          id?: string
          tenant_id: string
          list_id: string
          reviewer_user_id: string
          status?: string
          requested_by?: string | null
          requested_at?: string
          done_at?: string | null
        }
        Update: {
          id?: string
          tenant_id?: string
          list_id?: string
          reviewer_user_id?: string
          status?: string
          requested_by?: string | null
          requested_at?: string
          done_at?: string | null
        }
        Relationships: []
      }
      candidate_list_review_comments: {
        Row: {
          id: string
          tenant_id: string
          list_id: string
          entry_id: string | null
          author_user_id: string
          body: string
          created_at: string
        }
        Insert: {
          id?: string
          tenant_id: string
          list_id: string
          entry_id?: string | null
          author_user_id: string
          body: string
          created_at?: string
        }
        Update: {
          id?: string
          tenant_id?: string
          list_id?: string
          entry_id?: string | null
          author_user_id?: string
          body?: string
          created_at?: string
        }
        Relationships: []
      }
      expert_qualification_memos: {
        Row: {
          id: string
          tenant_id: string
          expert_id: string
          project_id: string | null
          position_id: string | null
          body: string
          created_by: string | null
          is_practice: boolean
          created_at: string
        }
        Insert: {
          id?: string
          tenant_id: string
          expert_id: string
          project_id?: string | null
          position_id?: string | null
          body: string
          created_by?: string | null
          is_practice?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          tenant_id?: string
          expert_id?: string
          project_id?: string | null
          position_id?: string | null
          body?: string
          created_by?: string | null
          is_practice?: boolean
          created_at?: string
        }
        Relationships: []
      }
      expert_resume_summaries: {
        Row: {
          id: string
          expert_id: string
          /** null = 프로필 이력(experts.bio) 요약 (2026-12-29) */
          document_id: string | null
          status: string
          summary: string | null
          model: string | null
          prompt_version: string | null
          source_kind: string | null
          source_hash: string | null
          error_note: string | null
          generated_at: string
          created_at: string
        }
        Insert: {
          id?: string
          expert_id: string
          document_id?: string | null
          status: string
          summary?: string | null
          model?: string | null
          prompt_version?: string | null
          source_kind?: string | null
          source_hash?: string | null
          error_note?: string | null
          generated_at?: string
          created_at?: string
        }
        Update: {
          id?: string
          expert_id?: string
          document_id?: string | null
          status?: string
          summary?: string | null
          model?: string | null
          prompt_version?: string | null
          source_kind?: string | null
          source_hash?: string | null
          error_note?: string | null
          generated_at?: string
          created_at?: string
        }
        Relationships: []
      }
      staff_notes: {
        Row: {
          id: string
          tenant_id: string
          batch_id: string
          sender_user_id: string
          recipient_user_id: string
          topic_kind: string
          project_id: string | null
          topic_label: string | null
          body: string
          read_at: string | null
          sender_hidden_at: string | null
          recipient_hidden_at: string | null
          is_practice: boolean
          created_at: string
        }
        Insert: {
          id?: string
          tenant_id: string
          batch_id?: string
          sender_user_id: string
          recipient_user_id: string
          topic_kind: string
          project_id?: string | null
          topic_label?: string | null
          body: string
          read_at?: string | null
          sender_hidden_at?: string | null
          recipient_hidden_at?: string | null
          is_practice?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          tenant_id?: string
          batch_id?: string
          sender_user_id?: string
          recipient_user_id?: string
          topic_kind?: string
          project_id?: string | null
          topic_label?: string | null
          body?: string
          read_at?: string | null
          sender_hidden_at?: string | null
          recipient_hidden_at?: string | null
          is_practice?: boolean
          created_at?: string
        }
        Relationships: []
      }
      session_payment_attachments: {
        Row: {
          id: string
          tenant_id: string
          project_id: string
          slot_id: string
          file_name: string
          storage_path: string
          mime_type: string | null
          file_size_bytes: number | null
          uploaded_by: string | null
          is_practice: boolean
          created_at: string
        }
        Insert: {
          id?: string
          tenant_id: string
          project_id: string
          slot_id: string
          file_name: string
          storage_path: string
          mime_type?: string | null
          file_size_bytes?: number | null
          uploaded_by?: string | null
          is_practice?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          tenant_id?: string
          project_id?: string
          slot_id?: string
          file_name?: string
          storage_path?: string
          mime_type?: string | null
          file_size_bytes?: number | null
          uploaded_by?: string | null
          is_practice?: boolean
          created_at?: string
        }
        Relationships: []
      }
      project_reviews: {
        Row: {
          id: string
          tenant_id: string
          project_id: string
          contract_type: string | null
          recruit_done: boolean | null
          recruit_note: string | null
          deposit_done: boolean
          form_transfer_done: boolean
          form_transfer_note: string | null
          client_contact: string | null
          event_dates_text: string | null
          venue_text: string | null
          created_by: string | null
          updated_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          tenant_id: string
          project_id: string
          contract_type?: string | null
          recruit_done?: boolean | null
          recruit_note?: string | null
          deposit_done?: boolean
          form_transfer_done?: boolean
          form_transfer_note?: string | null
          client_contact?: string | null
          event_dates_text?: string | null
          venue_text?: string | null
          created_by?: string | null
          updated_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          tenant_id?: string
          project_id?: string
          contract_type?: string | null
          recruit_done?: boolean | null
          recruit_note?: string | null
          deposit_done?: boolean
          form_transfer_done?: boolean
          form_transfer_note?: string | null
          client_contact?: string | null
          event_dates_text?: string | null
          venue_text?: string | null
          created_by?: string | null
          updated_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      project_review_items: {
        Row: {
          id: string
          tenant_id: string
          project_id: string
          section: string
          sort_order: number
          subject: string
          expert_id: string | null
          form: string | null
          body: string
          created_by: string | null
          updated_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          tenant_id: string
          project_id: string
          section: string
          sort_order?: number
          subject?: string
          expert_id?: string | null
          form?: string | null
          body?: string
          created_by?: string | null
          updated_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          tenant_id?: string
          project_id?: string
          section?: string
          sort_order?: number
          subject?: string
          expert_id?: string | null
          form?: string | null
          body?: string
          created_by?: string | null
          updated_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      project_quotes: {
        Row: {
          id: string
          tenant_id: string
          project_id: string
          version: number
          status: string
          title: string
          headcount: string | null
          period_text: string | null
          quote_date: string | null
          valid_text: string | null
          client_name: string | null
          supplier_name: string | null
          supplier_reg_no: string | null
          supplier_ceo: string | null
          supplier_address: string | null
          supplier_biz_type: string | null
          supplier_biz_item: string | null
          supplier_phone: string | null
          supplier_email: string | null
          indirect_label: string
          indirect_rate: number
          profit_label: string
          profit_rate: number
          vat_rate: number
          rounding: string
          note: string | null
          issued_at: string | null
          issued_by: string | null
          is_practice: boolean
          created_by: string | null
          updated_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          tenant_id: string
          project_id: string
          version?: number
          status?: string
          title?: string
          headcount?: string | null
          period_text?: string | null
          quote_date?: string | null
          valid_text?: string | null
          client_name?: string | null
          supplier_name?: string | null
          supplier_reg_no?: string | null
          supplier_ceo?: string | null
          supplier_address?: string | null
          supplier_biz_type?: string | null
          supplier_biz_item?: string | null
          supplier_phone?: string | null
          supplier_email?: string | null
          indirect_label?: string
          indirect_rate?: number
          profit_label?: string
          profit_rate?: number
          vat_rate?: number
          rounding?: string
          note?: string | null
          issued_at?: string | null
          issued_by?: string | null
          is_practice?: boolean
          created_by?: string | null
          updated_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          tenant_id?: string
          project_id?: string
          version?: number
          status?: string
          title?: string
          headcount?: string | null
          period_text?: string | null
          quote_date?: string | null
          valid_text?: string | null
          client_name?: string | null
          supplier_name?: string | null
          supplier_reg_no?: string | null
          supplier_ceo?: string | null
          supplier_address?: string | null
          supplier_biz_type?: string | null
          supplier_biz_item?: string | null
          supplier_phone?: string | null
          supplier_email?: string | null
          indirect_label?: string
          indirect_rate?: number
          profit_label?: string
          profit_rate?: number
          vat_rate?: number
          rounding?: string
          note?: string | null
          issued_at?: string | null
          issued_by?: string | null
          is_practice?: boolean
          created_by?: string | null
          updated_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      project_quote_items: {
        Row: {
          id: string
          tenant_id: string
          quote_id: string
          sort_order: number
          section: string | null
          name: string
          qty: number
          qty_unit: string | null
          times: number
          times_unit: string | null
          days: number
          days_unit: string | null
          unit_price: number
          note: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          tenant_id: string
          quote_id: string
          sort_order?: number
          section?: string | null
          name?: string
          qty?: number
          qty_unit?: string | null
          times?: number
          times_unit?: string | null
          days?: number
          days_unit?: string | null
          unit_price?: number
          note?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          tenant_id?: string
          quote_id?: string
          sort_order?: number
          section?: string | null
          name?: string
          qty?: number
          qty_unit?: string | null
          times?: number
          times_unit?: string | null
          days?: number
          days_unit?: string | null
          unit_price?: number
          note?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      project_cost_sheets: {
        Row: {
          id: string
          tenant_id: string
          project_id: string
          kind: string
          version: number
          status: string
          quote_id: string | null
          source_sheet_id: string | null
          source_version: number | null
          base_total: number
          base_vat: number
          base_proposal: number
          base_trimmed: number
          travel_note: string | null
          travel_amount: number
          travel_refundable: boolean
          reserve_note: string | null
          reserve_amount: number
          reserve_refundable: boolean
          submitted_at: string | null
          submitted_by: string | null
          approved_at: string | null
          approved_by: string | null
          edit_grant_to: string | null
          edit_grant_by: string | null
          edit_grant_at: string | null
          is_practice: boolean
          created_by: string | null
          updated_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          tenant_id: string
          project_id: string
          kind: string
          version?: number
          status?: string
          quote_id?: string | null
          source_sheet_id?: string | null
          source_version?: number | null
          base_total?: number
          base_vat?: number
          base_proposal?: number
          base_trimmed?: number
          travel_note?: string | null
          travel_amount?: number
          travel_refundable?: boolean
          reserve_note?: string | null
          reserve_amount?: number
          reserve_refundable?: boolean
          submitted_at?: string | null
          submitted_by?: string | null
          approved_at?: string | null
          approved_by?: string | null
          edit_grant_to?: string | null
          edit_grant_by?: string | null
          edit_grant_at?: string | null
          is_practice?: boolean
          created_by?: string | null
          updated_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          tenant_id?: string
          project_id?: string
          kind?: string
          version?: number
          status?: string
          quote_id?: string | null
          source_sheet_id?: string | null
          source_version?: number | null
          base_total?: number
          base_vat?: number
          base_proposal?: number
          base_trimmed?: number
          travel_note?: string | null
          travel_amount?: number
          travel_refundable?: boolean
          reserve_note?: string | null
          reserve_amount?: number
          reserve_refundable?: boolean
          submitted_at?: string | null
          submitted_by?: string | null
          approved_at?: string | null
          approved_by?: string | null
          edit_grant_to?: string | null
          edit_grant_by?: string | null
          edit_grant_at?: string | null
          is_practice?: boolean
          created_by?: string | null
          updated_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      project_cost_lines: {
        Row: {
          id: string
          tenant_id: string
          sheet_id: string
          sort_order: number
          base_section: string | null
          base_name: string | null
          base_amount: number
          compare_note: string | null
          compare_spend: number | null
          note: string | null
          spend: number
          vat_refundable: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          tenant_id: string
          sheet_id: string
          sort_order?: number
          base_section?: string | null
          base_name?: string | null
          base_amount?: number
          compare_note?: string | null
          compare_spend?: number | null
          note?: string | null
          spend?: number
          vat_refundable?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          tenant_id?: string
          sheet_id?: string
          sort_order?: number
          base_section?: string | null
          base_name?: string | null
          base_amount?: number
          compare_note?: string | null
          compare_spend?: number | null
          note?: string | null
          spend?: number
          vat_refundable?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      quote_logs: {
        Row: {
          id: string
          tenant_id: string
          project_id: string | null
          doc_type: string
          doc_id: string | null
          version: number | null
          action: string
          item_title: string | null
          field: string | null
          before_value: string | null
          after_value: string | null
          actor_user_id: string | null
          actor_name: string | null
          is_practice: boolean
          created_at: string
        }
        Insert: {
          id?: string
          tenant_id: string
          project_id?: string | null
          doc_type: string
          doc_id?: string | null
          version?: number | null
          action: string
          item_title?: string | null
          field?: string | null
          before_value?: string | null
          after_value?: string | null
          actor_user_id?: string | null
          actor_name?: string | null
          is_practice?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          tenant_id?: string
          project_id?: string | null
          doc_type?: string
          doc_id?: string | null
          version?: number | null
          action?: string
          item_title?: string | null
          field?: string | null
          before_value?: string | null
          after_value?: string | null
          actor_user_id?: string | null
          actor_name?: string | null
          is_practice?: boolean
          created_at?: string
        }
        Relationships: []
      }
      checklist_templates: {
        Row: {
          id: string
          tenant_id: string
          kind: string
          name: string
          sort_order: number
          is_active: boolean
          created_by: string | null
          updated_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          tenant_id: string
          kind: string
          name: string
          sort_order?: number
          is_active?: boolean
          created_by?: string | null
          updated_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          tenant_id?: string
          kind?: string
          name?: string
          sort_order?: number
          is_active?: boolean
          created_by?: string | null
          updated_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      checklist_template_items: {
        Row: {
          id: string
          tenant_id: string
          template_id: string
          sort_order: number
          phase: string | null
          category: string | null
          subcategory: string | null
          title: string
          offset_days: number | null
          quantity: string | null
          note: string | null
          created_by: string | null
          updated_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          tenant_id: string
          template_id: string
          sort_order?: number
          phase?: string | null
          category?: string | null
          subcategory?: string | null
          title: string
          offset_days?: number | null
          quantity?: string | null
          note?: string | null
          created_by?: string | null
          updated_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          tenant_id?: string
          template_id?: string
          sort_order?: number
          phase?: string | null
          category?: string | null
          subcategory?: string | null
          title?: string
          offset_days?: number | null
          quantity?: string | null
          note?: string | null
          created_by?: string | null
          updated_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      project_checklists: {
        Row: {
          id: string
          tenant_id: string
          project_id: string
          kind: string
          template_id: string | null
          name: string
          dday_date: string | null
          is_practice: boolean
          created_by: string | null
          updated_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          tenant_id: string
          project_id: string
          kind: string
          template_id?: string | null
          name: string
          dday_date?: string | null
          is_practice?: boolean
          created_by?: string | null
          updated_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          tenant_id?: string
          project_id?: string
          kind?: string
          template_id?: string | null
          name?: string
          dday_date?: string | null
          is_practice?: boolean
          created_by?: string | null
          updated_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      project_checklist_items: {
        Row: {
          id: string
          tenant_id: string
          checklist_id: string
          project_id: string
          sort_order: number
          phase: string | null
          category: string | null
          subcategory: string | null
          title: string
          offset_days: number | null
          quantity: string | null
          assignee_user_id: string | null
          planned_due_on: string | null
          planned_due_set_on: string | null
          planned_due_set_by: string | null
          completed_on: string | null
          note: string | null
          memo: string | null
          check1: string | null
          check2: string | null
          decision: string | null
          applicable: string | null
          color: string | null
          is_practice: boolean
          created_by: string | null
          updated_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          tenant_id: string
          checklist_id: string
          project_id: string
          sort_order?: number
          phase?: string | null
          category?: string | null
          subcategory?: string | null
          title: string
          offset_days?: number | null
          quantity?: string | null
          assignee_user_id?: string | null
          planned_due_on?: string | null
          planned_due_set_on?: string | null
          planned_due_set_by?: string | null
          completed_on?: string | null
          note?: string | null
          memo?: string | null
          check1?: string | null
          check2?: string | null
          decision?: string | null
          applicable?: string | null
          color?: string | null
          is_practice?: boolean
          created_by?: string | null
          updated_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          tenant_id?: string
          checklist_id?: string
          project_id?: string
          sort_order?: number
          phase?: string | null
          category?: string | null
          subcategory?: string | null
          title?: string
          offset_days?: number | null
          quantity?: string | null
          assignee_user_id?: string | null
          planned_due_on?: string | null
          planned_due_set_on?: string | null
          planned_due_set_by?: string | null
          completed_on?: string | null
          note?: string | null
          memo?: string | null
          check1?: string | null
          check2?: string | null
          decision?: string | null
          applicable?: string | null
          color?: string | null
          is_practice?: boolean
          created_by?: string | null
          updated_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      project_checklist_due_changes: {
        Row: {
          id: string
          tenant_id: string
          item_id: string
          project_id: string
          changed_on: string
          prev_due_on: string | null
          new_due_on: string | null
          reason: string
          changed_by: string | null
          changed_by_grade: string | null
          opened_by: string | null
          opened_at: string | null
          is_practice: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          tenant_id: string
          item_id: string
          project_id: string
          changed_on: string
          prev_due_on?: string | null
          new_due_on?: string | null
          reason: string
          changed_by?: string | null
          changed_by_grade?: string | null
          opened_by?: string | null
          opened_at?: string | null
          is_practice?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          tenant_id?: string
          item_id?: string
          project_id?: string
          changed_on?: string
          prev_due_on?: string | null
          new_due_on?: string | null
          reason?: string
          changed_by?: string | null
          changed_by_grade?: string | null
          opened_by?: string | null
          opened_at?: string | null
          is_practice?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      checklist_logs: {
        Row: {
          id: string
          tenant_id: string
          scope: string
          template_id: string | null
          checklist_id: string | null
          project_id: string | null
          item_id: string | null
          action: string
          item_title: string | null
          field: string | null
          before_value: string | null
          after_value: string | null
          actor_user_id: string | null
          actor_name: string | null
          is_practice: boolean
          created_at: string
        }
        Insert: {
          id?: string
          tenant_id: string
          scope: string
          template_id?: string | null
          checklist_id?: string | null
          project_id?: string | null
          item_id?: string | null
          action: string
          item_title?: string | null
          field?: string | null
          before_value?: string | null
          after_value?: string | null
          actor_user_id?: string | null
          actor_name?: string | null
          is_practice?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          tenant_id?: string
          scope?: string
          template_id?: string | null
          checklist_id?: string | null
          project_id?: string | null
          item_id?: string | null
          action?: string
          item_title?: string | null
          field?: string | null
          before_value?: string | null
          after_value?: string | null
          actor_user_id?: string | null
          actor_name?: string | null
          is_practice?: boolean
          created_at?: string
        }
        Relationships: []
      }
      ad_consents: {
        Row: {
          auth_user_id: string | null
          channel: string
          created_at: string
          expert_id: string | null
          granted: boolean
          granted_at: string | null
          id: string
          revoked_at: string | null
          terms_version: string | null
          updated_at: string
        }
        Insert: {
          auth_user_id?: string | null
          channel: string
          created_at?: string
          expert_id?: string | null
          granted: boolean
          granted_at?: string | null
          id?: string
          revoked_at?: string | null
          terms_version?: string | null
          updated_at?: string
        }
        Update: {
          auth_user_id?: string | null
          channel?: string
          created_at?: string
          expert_id?: string | null
          granted?: boolean
          granted_at?: string | null
          id?: string
          revoked_at?: string | null
          terms_version?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ad_consents_expert_id_fkey"
            columns: ["expert_id"]
            isOneToOne: false
            referencedRelation: "experts"
            referencedColumns: ["id"]
          },
        ]
      }
      ad_unsubscribes: {
        Row: {
          channel: string
          created_at: string
          email: string | null
          expert_id: string | null
          id: string
          phone: string | null
          tenant_id: string
        }
        Insert: {
          channel?: string
          created_at?: string
          email?: string | null
          expert_id?: string | null
          id?: string
          phone?: string | null
          tenant_id: string
        }
        Update: {
          channel?: string
          created_at?: string
          email?: string | null
          expert_id?: string | null
          id?: string
          phone?: string | null
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ad_unsubscribes_expert_id_fkey"
            columns: ["expert_id"]
            isOneToOne: false
            referencedRelation: "experts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_unsubscribes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      approval_delegations: {
        Row: {
          created_at: string
          delegate_user_id: string
          delegator_user_id: string
          ends_on: string
          id: string
          is_active: boolean
          reason: string | null
          starts_on: string
          tenant_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          delegate_user_id: string
          delegator_user_id: string
          ends_on: string
          id?: string
          is_active?: boolean
          reason?: string | null
          starts_on: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          delegate_user_id?: string
          delegator_user_id?: string
          ends_on?: string
          id?: string
          is_active?: boolean
          reason?: string | null
          starts_on?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "approval_delegations_delegate_user_id_fkey"
            columns: ["delegate_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "approval_delegations_delegator_user_id_fkey"
            columns: ["delegator_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "approval_delegations_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      approval_rule_steps: {
        Row: {
          approver_user_id: string
          created_at: string
          id: string
          rule_id: string
          step_kind: string
          step_order: number
          tenant_id: string
          updated_at: string
        }
        Insert: {
          approver_user_id: string
          created_at?: string
          id?: string
          rule_id: string
          step_kind?: string
          step_order: number
          tenant_id: string
          updated_at?: string
        }
        Update: {
          approver_user_id?: string
          created_at?: string
          id?: string
          rule_id?: string
          step_kind?: string
          step_order?: number
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "approval_rule_steps_approver_user_id_fkey"
            columns: ["approver_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "approval_rule_steps_rule_id_fkey"
            columns: ["rule_id"]
            isOneToOne: false
            referencedRelation: "approval_rules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "approval_rule_steps_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      approval_rules: {
        Row: {
          approval_type: string | null
          created_at: string
          created_by: string | null
          id: string
          is_active: boolean
          max_amount: number | null
          min_amount: number | null
          name: string
          priority: number
          superseded_by_id: string | null
          tenant_id: string
          updated_at: string
          version: number
        }
        Insert: {
          approval_type?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          max_amount?: number | null
          min_amount?: number | null
          name: string
          priority?: number
          superseded_by_id?: string | null
          tenant_id: string
          updated_at?: string
          version?: number
        }
        Update: {
          approval_type?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          max_amount?: number | null
          min_amount?: number | null
          name?: string
          priority?: number
          superseded_by_id?: string | null
          tenant_id?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "approval_rules_superseded_by_id_fkey"
            columns: ["superseded_by_id"]
            isOneToOne: false
            referencedRelation: "approval_rules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "approval_rules_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      approval_steps: {
        Row: {
          acted_at: string | null
          acted_by_user_id: string | null
          approval_id: string
          approver_user_id: string | null
          step_grade: string | null
          comment: string | null
          created_at: string
          id: string
          status: string
          step_kind: string
          step_order: number
          tenant_id: string
          updated_at: string
        }
        Insert: {
          acted_at?: string | null
          acted_by_user_id?: string | null
          approval_id: string
          approver_user_id?: string | null
          step_grade?: string | null
          comment?: string | null
          created_at?: string
          id?: string
          status?: string
          step_kind?: string
          step_order: number
          tenant_id: string
          updated_at?: string
        }
        Update: {
          acted_at?: string | null
          acted_by_user_id?: string | null
          approval_id?: string
          approver_user_id?: string | null
          step_grade?: string | null
          comment?: string | null
          created_at?: string
          id?: string
          status?: string
          step_kind?: string
          step_order?: number
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "approval_steps_acted_by_user_id_fkey"
            columns: ["acted_by_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "approval_steps_approval_id_fkey"
            columns: ["approval_id"]
            isOneToOne: false
            referencedRelation: "approvals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "approval_steps_approver_user_id_fkey"
            columns: ["approver_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "approval_steps_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      approvals: {
        Row: {
          is_practice: boolean
          amount: number | null
          applied_rule_id: string | null
          approval_kind: string
          approval_type: string
          body: string | null
          completed_at: string | null
          created_at: string
          id: string
          project_id: string | null
          requester_user_id: string
          resubmitted_from_id: string | null
          status: string
          tenant_id: string
          title: string
          updated_at: string
        }
        Insert: {
          is_practice?: boolean
          amount?: number | null
          applied_rule_id?: string | null
          approval_kind?: string
          approval_type?: string
          body?: string | null
          completed_at?: string | null
          created_at?: string
          id?: string
          project_id?: string | null
          requester_user_id: string
          resubmitted_from_id?: string | null
          status?: string
          tenant_id: string
          title: string
          updated_at?: string
        }
        Update: {
          is_practice?: boolean
          amount?: number | null
          applied_rule_id?: string | null
          approval_kind?: string
          approval_type?: string
          body?: string | null
          completed_at?: string | null
          created_at?: string
          id?: string
          project_id?: string | null
          requester_user_id?: string
          resubmitted_from_id?: string | null
          status?: string
          tenant_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "approvals_applied_rule_id_fkey"
            columns: ["applied_rule_id"]
            isOneToOne: false
            referencedRelation: "approval_rules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "approvals_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "approvals_requester_user_id_fkey"
            columns: ["requester_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "approvals_resubmitted_from_id_fkey"
            columns: ["resubmitted_from_id"]
            isOneToOne: false
            referencedRelation: "approvals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "approvals_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      auth_email_cooldowns: {
        Row: {
          email: string
          last_sent_at: string
        }
        Insert: {
          email: string
          last_sent_at?: string
        }
        Update: {
          email?: string
          last_sent_at?: string
        }
        Relationships: []
      }
      audit_logs: {
        Row: {
          action: string
          actor_auth_user_id: string | null
          actor_role: string | null
          after_data: Json | null
          before_data: Json | null
          created_at: string
          id: string
          ip_address: unknown
          resource_id: string | null
          resource_type: string
          tenant_id: string | null
          user_agent: string | null
        }
        Insert: {
          action: string
          actor_auth_user_id?: string | null
          actor_role?: string | null
          after_data?: Json | null
          before_data?: Json | null
          created_at?: string
          id?: string
          ip_address?: unknown
          resource_id?: string | null
          resource_type: string
          tenant_id?: string | null
          user_agent?: string | null
        }
        Update: {
          action?: string
          actor_auth_user_id?: string | null
          actor_role?: string | null
          after_data?: Json | null
          before_data?: Json | null
          created_at?: string
          id?: string
          ip_address?: unknown
          resource_id?: string | null
          resource_type?: string
          tenant_id?: string | null
          user_agent?: string | null
        }
        Relationships: []
      }
      client_error_logs: {
        Row: {
          created_at: string
          error_digest: string | null
          id: string
          is_practice: boolean
          message: string
          path: string | null
          source: string
          stack_digest: string | null
          tenant_id: string | null
          user_agent: string | null
          user_id: string | null
          user_role: string | null
        }
        Insert: {
          created_at?: string
          error_digest?: string | null
          id?: string
          is_practice?: boolean
          message: string
          path?: string | null
          source?: string
          stack_digest?: string | null
          tenant_id?: string | null
          user_agent?: string | null
          user_id?: string | null
          user_role?: string | null
        }
        Update: {
          created_at?: string
          error_digest?: string | null
          id?: string
          is_practice?: boolean
          message?: string
          path?: string | null
          source?: string
          stack_digest?: string | null
          tenant_id?: string | null
          user_agent?: string | null
          user_id?: string | null
          user_role?: string | null
        }
        Relationships: []
      }
      consents: {
        Row: {
          auth_user_id: string
          consent_type: string
          created_at: string
          granted: boolean
          id: string
          target_tenant_id: string | null
          terms_version: string
          updated_at: string
        }
        Insert: {
          auth_user_id: string
          consent_type: string
          created_at?: string
          granted: boolean
          id?: string
          target_tenant_id?: string | null
          terms_version: string
          updated_at?: string
        }
        Update: {
          auth_user_id?: string
          consent_type?: string
          created_at?: string
          granted?: boolean
          id?: string
          target_tenant_id?: string | null
          terms_version?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "consents_target_tenant_id_fkey"
            columns: ["target_tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      document_requests: {
        Row: {
          completed_at: string | null
          created_at: string
          expert_id: string
          id: string
          message: string | null
          requested_by: string | null
          requested_types: string[]
          status: string
          tenant_id: string
          token_expires_at: string
          token_hash: string
          updated_at: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          expert_id: string
          id?: string
          message?: string | null
          requested_by?: string | null
          requested_types: string[]
          status?: string
          tenant_id: string
          token_expires_at: string
          token_hash: string
          updated_at?: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          expert_id?: string
          id?: string
          message?: string | null
          requested_by?: string | null
          requested_types?: string[]
          status?: string
          tenant_id?: string
          token_expires_at?: string
          token_hash?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "document_requests_expert_id_fkey"
            columns: ["expert_id"]
            isOneToOne: false
            referencedRelation: "experts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_requests_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      email_logs: {
        Row: {
          batch_id: string | null
          body: string
          created_at: string
          error_message: string | null
          id: string
          message_type: string
          recipient_email: string
          recipient_expert_id: string | null
          sent_by: string | null
          status: string
          subject: string
          tenant_id: string | null
          project_id: string | null
          engagement_ids: string[] | null
          purpose: string | null
          body_html: string | null
          provider: string | null
          provider_message_id: string | null
          delivery_status: string | null
          delivered_at: string | null
          opened_at: string | null
          bounced_at: string | null
          delivery_detail: string | null
          delivery_updated_at: string | null
        }
        Insert: {
          batch_id?: string | null
          body: string
          created_at?: string
          error_message?: string | null
          id?: string
          message_type: string
          recipient_email: string
          recipient_expert_id?: string | null
          sent_by?: string | null
          status: string
          subject: string
          tenant_id?: string | null
          project_id?: string | null
          engagement_ids?: string[] | null
          purpose?: string | null
          body_html?: string | null
          provider?: string | null
          provider_message_id?: string | null
          delivery_status?: string | null
          delivered_at?: string | null
          opened_at?: string | null
          bounced_at?: string | null
          delivery_detail?: string | null
          delivery_updated_at?: string | null
        }
        Update: {
          project_id?: string | null
          engagement_ids?: string[] | null
          purpose?: string | null
          body_html?: string | null
          provider?: string | null
          provider_message_id?: string | null
          delivery_status?: string | null
          delivered_at?: string | null
          opened_at?: string | null
          bounced_at?: string | null
          delivery_detail?: string | null
          delivery_updated_at?: string | null
          batch_id?: string | null
          body?: string
          created_at?: string
          error_message?: string | null
          id?: string
          message_type?: string
          recipient_email?: string
          recipient_expert_id?: string | null
          sent_by?: string | null
          status?: string
          subject?: string
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "email_logs_recipient_expert_id_fkey"
            columns: ["recipient_expert_id"]
            isOneToOne: false
            referencedRelation: "experts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_logs_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      expert_document_grants: {
        Row: {
          created_at: string
          document_type: string
          granted_at: string
          id: string
          link_id: string
          revoked_at: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          document_type: string
          granted_at?: string
          id?: string
          link_id: string
          revoked_at?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          document_type?: string
          granted_at?: string
          id?: string
          link_id?: string
          revoked_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "expert_document_grants_link_id_fkey"
            columns: ["link_id"]
            isOneToOne: false
            referencedRelation: "expert_tenant_links"
            referencedColumns: ["id"]
          },
        ]
      }
      expert_document_history: {
        Row: {
          action: string
          actor_auth_user_id: string | null
          created_at: string
          document_id: string
          expert_id: string
          id: string
          updated_at: string
        }
        Insert: {
          action: string
          actor_auth_user_id?: string | null
          created_at?: string
          document_id: string
          expert_id: string
          id?: string
          updated_at?: string
        }
        Update: {
          action?: string
          actor_auth_user_id?: string | null
          created_at?: string
          document_id?: string
          expert_id?: string
          id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "expert_document_history_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "expert_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expert_document_history_expert_id_fkey"
            columns: ["expert_id"]
            isOneToOne: false
            referencedRelation: "experts"
            referencedColumns: ["id"]
          },
        ]
      }
      engagement_plans: {
        Row: {
          id: string
          tenant_id: string
          project_id: string
          revision: number
          status: string
          approval_id: string | null
          parent_plan_id: string | null
          slot_count: number
          position_count: number
          planned_amount: number
          planned_amount_max: number | null
          plan_signature: string
          note: string | null
          last_rejection_note: string | null
          submitted_by: string | null
          submitted_at: string | null
          approved_at: string | null
          flow: string
          feedback_note: string | null
          candidate_list_id: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          tenant_id: string
          project_id: string
          revision?: number
          status?: string
          approval_id?: string | null
          parent_plan_id?: string | null
          slot_count?: number
          position_count?: number
          planned_amount?: number
          planned_amount_max?: number | null
          plan_signature: string
          note?: string | null
          last_rejection_note?: string | null
          submitted_by?: string | null
          submitted_at?: string | null
          approved_at?: string | null
          flow?: string
          feedback_note?: string | null
          candidate_list_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          tenant_id?: string
          project_id?: string
          revision?: number
          status?: string
          approval_id?: string | null
          parent_plan_id?: string | null
          slot_count?: number
          position_count?: number
          planned_amount?: number
          planned_amount_max?: number | null
          plan_signature?: string
          note?: string | null
          last_rejection_note?: string | null
          submitted_by?: string | null
          submitted_at?: string | null
          approved_at?: string | null
          flow?: string
          feedback_note?: string | null
          candidate_list_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_mail_accounts: {
        Row: {
          id: string
          tenant_id: string
          user_id: string
          provider: string
          smtp_host: string
          smtp_port: number
          smtp_secure: boolean
          username: string
          from_email: string
          password_encrypted: string
          is_active: boolean
          verified_at: string | null
          last_used_at: string | null
          last_error: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          tenant_id: string
          user_id: string
          provider: string
          smtp_host: string
          smtp_port: number
          smtp_secure?: boolean
          username: string
          from_email: string
          password_encrypted: string
          is_active?: boolean
          verified_at?: string | null
          last_used_at?: string | null
          last_error?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          tenant_id?: string
          user_id?: string
          provider?: string
          smtp_host?: string
          smtp_port?: number
          smtp_secure?: boolean
          username?: string
          from_email?: string
          password_encrypted?: string
          is_active?: boolean
          verified_at?: string | null
          last_used_at?: string | null
          last_error?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      tenant_email_settings: {
        Row: {
          tenant_id: string
          personal_mail_allowed: boolean
          updated_by: string | null
          updated_at: string
        }
        Insert: {
          tenant_id: string
          personal_mail_allowed?: boolean
          updated_by?: string | null
          updated_at?: string
        }
        Update: {
          tenant_id?: string
          personal_mail_allowed?: boolean
          updated_by?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      engagement_slot_stage_events: {
        Row: {
          id: string
          tenant_id: string
          project_id: string
          slot_id: string
          stage: string
          prev_stage: string | null
          source: string
          note: string | null
          actor_user_id: string | null
          created_at: string
        }
        Insert: {
          id?: string
          tenant_id: string
          project_id: string
          slot_id: string
          stage: string
          prev_stage?: string | null
          source: string
          note?: string | null
          actor_user_id?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          tenant_id?: string
          project_id?: string
          slot_id?: string
          stage?: string
          prev_stage?: string | null
          source?: string
          note?: string | null
          actor_user_id?: string | null
          created_at?: string
        }
        Relationships: []
      }
      project_client_contacts: {
        Row: {
          id: string
          tenant_id: string
          project_id: string
          name: string
          email: string
          phone: string | null
          org: string | null
          is_active: boolean
          created_by: string | null
          created_at: string
        }
        Insert: {
          id?: string
          tenant_id: string
          project_id: string
          name: string
          email: string
          phone?: string | null
          org?: string | null
          is_active?: boolean
          created_by?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          tenant_id?: string
          project_id?: string
          name?: string
          email?: string
          phone?: string | null
          org?: string | null
          is_active?: boolean
          created_by?: string | null
          created_at?: string
        }
        Relationships: []
      }
      client_plan_reviews: {
        Row: {
          id: string
          tenant_id: string
          project_id: string
          round: number
          token_hash: string
          subject: string
          recipient_name: string | null
          recipient_email: string
          send_method: string
          greeting: string | null
          sent_by: string | null
          sent_at: string
          opened_at: string | null
          last_replied_at: string | null
          revoked_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          tenant_id: string
          project_id: string
          round?: number
          token_hash: string
          subject: string
          recipient_name?: string | null
          recipient_email: string
          send_method?: string
          greeting?: string | null
          sent_by?: string | null
          sent_at?: string
          opened_at?: string | null
          last_replied_at?: string | null
          revoked_at?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          tenant_id?: string
          project_id?: string
          round?: number
          token_hash?: string
          subject?: string
          recipient_name?: string | null
          recipient_email?: string
          send_method?: string
          greeting?: string | null
          sent_by?: string | null
          sent_at?: string
          opened_at?: string | null
          last_replied_at?: string | null
          revoked_at?: string | null
          created_at?: string
        }
        Relationships: []
      }
      client_plan_review_sessions: {
        Row: {
          id: string
          tenant_id: string
          review_id: string
          slot_id: string | null
          slot_label: string
          schedule_text: string | null
          location_name: string | null
          role_text: string | null
          required_count: number
          staff_memo: string | null
          sort_order: number
        }
        Insert: {
          id?: string
          tenant_id: string
          review_id: string
          slot_id?: string | null
          slot_label: string
          schedule_text?: string | null
          location_name?: string | null
          role_text?: string | null
          required_count?: number
          staff_memo?: string | null
          sort_order?: number
        }
        Update: {
          id?: string
          tenant_id?: string
          review_id?: string
          slot_id?: string | null
          slot_label?: string
          schedule_text?: string | null
          location_name?: string | null
          role_text?: string | null
          required_count?: number
          staff_memo?: string | null
          sort_order?: number
        }
        Relationships: []
      }
      client_plan_review_candidates: {
        Row: {
          id: string
          tenant_id: string
          review_id: string
          review_session_id: string
          position_id: string | null
          expert_id: string | null
          rank: number
          is_target: boolean
          name: string
          affiliation: string | null
        }
        Insert: {
          id?: string
          tenant_id: string
          review_id: string
          review_session_id: string
          position_id?: string | null
          expert_id?: string | null
          rank?: number
          is_target?: boolean
          name: string
          affiliation?: string | null
        }
        Update: {
          id?: string
          tenant_id?: string
          review_id?: string
          review_session_id?: string
          position_id?: string | null
          expert_id?: string | null
          rank?: number
          is_target?: boolean
          name?: string
          affiliation?: string | null
        }
        Relationships: []
      }
      client_plan_review_replies: {
        Row: {
          id: string
          tenant_id: string
          review_id: string
          slot_id: string | null
          review_session_id: string | null
          body: string
          respondent_name: string | null
          source: string
          created_by: string | null
          created_at: string
        }
        Insert: {
          id?: string
          tenant_id: string
          review_id: string
          slot_id?: string | null
          review_session_id?: string | null
          body: string
          respondent_name?: string | null
          source?: string
          created_by?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          tenant_id?: string
          review_id?: string
          slot_id?: string | null
          review_session_id?: string | null
          body?: string
          respondent_name?: string | null
          source?: string
          created_by?: string | null
          created_at?: string
        }
        Relationships: []
      }
      approval_attachments: {
        Row: {
          id: string
          tenant_id: string
          approval_id: string
          kind: string
          ref_id: string | null
          title: string
          body_text: string | null
          storage_path: string | null
          created_by: string | null
          created_at: string
        }
        Insert: {
          id?: string
          tenant_id: string
          approval_id: string
          kind: string
          ref_id?: string | null
          title: string
          body_text?: string | null
          storage_path?: string | null
          created_by?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          tenant_id?: string
          approval_id?: string
          kind?: string
          ref_id?: string | null
          title?: string
          body_text?: string | null
          storage_path?: string | null
          created_by?: string | null
          created_at?: string
        }
        Relationships: []
      }
      engagement_plan_lines: {
        Row: {
          id: string
          tenant_id: string
          plan_id: string
          slot_id: string | null
          slot_date: string
          starts_time: string | null
          ends_time: string | null
          role_type: string
          role_description: string | null
          required_count: number
          fee_amount: number
          location_name: string | null
          subtotal: number
          created_at: string
        }
        Insert: {
          id?: string
          tenant_id: string
          plan_id: string
          slot_id?: string | null
          slot_date: string
          starts_time?: string | null
          ends_time?: string | null
          role_type: string
          role_description?: string | null
          required_count: number
          fee_amount?: number
          location_name?: string | null
          subtotal?: number
          created_at?: string
        }
        Update: {
          id?: string
          tenant_id?: string
          plan_id?: string
          slot_id?: string | null
          slot_date?: string
          starts_time?: string | null
          ends_time?: string | null
          role_type?: string
          role_description?: string | null
          required_count?: number
          fee_amount?: number
          location_name?: string | null
          subtotal?: number
          created_at?: string
        }
        Relationships: []
      }
      engagement_slots: {
        Row: {
          field_id: string | null
          period_end_date: string | null
          sort_order: number | null
          created_at: string
          created_by: string | null
          ends_time: string | null
          fee_amount: number | null
          id: string
          location_address: string | null
          location_name: string | null
          notes: string | null
          project_id: string
          required_count: number
          role_description: string | null
          role_type: string
          slot_date: string
          starts_time: string | null
          tenant_id: string
          updated_at: string
          session_name: string | null
          date_kind: string
          end_starts_time: string | null
          end_ends_time: string | null
          session_count_min: number | null
          session_count_max: number | null
          session_count_online: number | null
          session_count_offline: number | null
          delivery_mode: string | null
          unit_fee_online: number | null
          unit_fee_offline: number | null
          hours_per_session: number | null
          hourly_fee_online: number | null
          hourly_fee_offline: number | null
          completed_at: string | null
          completed_by: string | null
          work_stage: string | null
          work_stage_note: string | null
          work_stage_at: string | null
          work_stage_by: string | null
        }
        Insert: {
          completed_at?: string | null
          completed_by?: string | null
          work_stage?: string | null
          work_stage_note?: string | null
          work_stage_at?: string | null
          work_stage_by?: string | null
          date_kind?: string
          hours_per_session?: number | null
          end_starts_time?: string | null
          end_ends_time?: string | null
          session_count_min?: number | null
          session_count_max?: number | null
          session_count_online?: number | null
          session_count_offline?: number | null
          delivery_mode?: string | null
          unit_fee_online?: number | null
          unit_fee_offline?: number | null
          hourly_fee_online?: number | null
          hourly_fee_offline?: number | null
          field_id?: string | null
          period_end_date?: string | null
          sort_order?: number | null
          created_at?: string
          created_by?: string | null
          ends_time?: string | null
          fee_amount?: number | null
          id?: string
          location_address?: string | null
          location_name?: string | null
          notes?: string | null
          project_id: string
          required_count?: number
          role_description?: string | null
          role_type: string
          slot_date: string
          starts_time?: string | null
          tenant_id: string
          updated_at?: string
          session_name?: string | null
        }
        Update: {
          completed_at?: string | null
          completed_by?: string | null
          work_stage?: string | null
          work_stage_note?: string | null
          work_stage_at?: string | null
          work_stage_by?: string | null
          date_kind?: string
          hours_per_session?: number | null
          end_starts_time?: string | null
          end_ends_time?: string | null
          session_count_min?: number | null
          session_count_max?: number | null
          session_count_online?: number | null
          session_count_offline?: number | null
          delivery_mode?: string | null
          unit_fee_online?: number | null
          unit_fee_offline?: number | null
          hourly_fee_online?: number | null
          hourly_fee_offline?: number | null
          field_id?: string | null
          period_end_date?: string | null
          sort_order?: number | null
          created_at?: string
          created_by?: string | null
          ends_time?: string | null
          fee_amount?: number | null
          id?: string
          location_address?: string | null
          location_name?: string | null
          notes?: string | null
          project_id?: string
          required_count?: number
          role_description?: string | null
          role_type?: string
          slot_date?: string
          starts_time?: string | null
          tenant_id?: string
          updated_at?: string
          session_name?: string | null
        }
        Relationships: []
      }
      engagement_slot_dates: {
        Row: {
          id: string
          tenant_id: string
          slot_id: string
          on_date: string
          starts_time: string | null
          ends_time: string | null
          sort_order: number
          is_practice: boolean
          created_at: string
        }
        Insert: {
          id?: string
          tenant_id: string
          slot_id: string
          on_date: string
          starts_time?: string | null
          ends_time?: string | null
          sort_order?: number
          is_practice?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          tenant_id?: string
          slot_id?: string
          on_date?: string
          starts_time?: string | null
          ends_time?: string | null
          sort_order?: number
          is_practice?: boolean
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "engagement_slot_dates_slot_id_fkey"
            columns: ["slot_id"]
            isOneToOne: false
            referencedRelation: "engagement_slots"
            referencedColumns: ["id"]
          },
        ]
      }
      engagement_slot_positions: {
        Row: {
          code: string
          created_at: string
          engagement_id: string | null
          expert_id: string | null
          id: string
          expected_fee: number | null
          expected_fee_max: number | null
          unit_fee_online: number | null
          unit_fee_offline: number | null
          hourly_fee_online: number | null
          hourly_fee_offline: number | null
          fee_custom: boolean
          position_no: number
          rank: number | null
          slot_id: string
          status: string
          tenant_id: string
          updated_at: string
          assigned_expert_id: string | null
          assigned_at: string | null
          assigned_by: string | null
        }
        Insert: {
          expected_fee_max?: number | null
          unit_fee_online?: number | null
          unit_fee_offline?: number | null
          hourly_fee_online?: number | null
          hourly_fee_offline?: number | null
          fee_custom?: boolean
          code: string
          created_at?: string
          engagement_id?: string | null
          expert_id?: string | null
          id?: string
          expected_fee?: number | null
          position_no: number
          rank?: number | null
          slot_id: string
          status?: string
          tenant_id: string
          updated_at?: string
          assigned_expert_id?: string | null
          assigned_at?: string | null
          assigned_by?: string | null
        }
        Update: {
          expected_fee_max?: number | null
          unit_fee_online?: number | null
          unit_fee_offline?: number | null
          hourly_fee_online?: number | null
          hourly_fee_offline?: number | null
          fee_custom?: boolean
          code?: string
          created_at?: string
          engagement_id?: string | null
          expert_id?: string | null
          id?: string
          expected_fee?: number | null
          position_no?: number
          rank?: number | null
          slot_id?: string
          status?: string
          tenant_id?: string
          updated_at?: string
          assigned_expert_id?: string | null
          assigned_at?: string | null
          assigned_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "engagement_slot_positions_slot_id_fkey"
            columns: ["slot_id"]
            isOneToOne: false
            referencedRelation: "engagement_slots"
            referencedColumns: ["id"]
          },
        ]
      }
      engagement_acceptance_attachments: {
        Row: {
          acceptance_id: string
          created_at: string
          file_name: string
          file_size_bytes: number | null
          id: string
          mime_type: string | null
          storage_path: string
          tenant_id: string
          uploaded_by: string | null
        }
        Insert: {
          acceptance_id: string
          created_at?: string
          file_name: string
          file_size_bytes?: number | null
          id?: string
          mime_type?: string | null
          storage_path: string
          tenant_id: string
          uploaded_by?: string | null
        }
        Update: {
          acceptance_id?: string
          created_at?: string
          file_name?: string
          file_size_bytes?: number | null
          id?: string
          mime_type?: string | null
          storage_path?: string
          tenant_id?: string
          uploaded_by?: string | null
        }
        Relationships: []
      }
      engagement_acceptances: {
        Row: {
          accepted_at: string
          created_at: string
          engagement_id: string
          expert_id: string
          expert_name: string
          fee_amount: number | null
          has_signature: boolean
          id: string
          letter_no: string
          project_name: string | null
          role_description: string
          seal_path: string | null
          signature_path: string | null
          signed_via: string
          signer_ip: string | null
          starts_on: string | null
          ends_on: string | null
          tenant_id: string
          tenant_name: string
        
          ends_time: string | null
          event_summary: string | null
          location_address: string | null
          location_name: string | null
          program_name: string | null
          role_type: string | null
          special_notes: string | null
          starts_time: string | null
        
          confirmed_at: string | null
          confirmed_by: string | null
          guide_note: string | null
          map_image_path: string | null
          map_url: string | null
          sent_at: string | null
          signed_at: string | null
          status: string
        
          account_holder: string | null
          account_last4: string | null
          bank_name: string | null
          payment_due_note: string | null
          payment_type: string | null
          submission_docs: string | null
          session_name: string | null
          position_code: string | null
          schedule_text: string | null

          is_practice: boolean
          letter_token_hash: string | null
          letter_token_issued_at: string | null
          letter_opened_at: string | null
          signer_name: string | null
        }
        Insert: {
          accepted_at?: string
          created_at?: string
          engagement_id: string
          expert_id: string
          expert_name: string
          fee_amount?: number | null
          has_signature?: boolean
          id?: string
          letter_no: string
          project_name?: string | null
          role_description: string
          seal_path?: string | null
          signature_path?: string | null
          signed_via: string
          signer_ip?: string | null
          starts_on?: string | null
          ends_on?: string | null
          tenant_id: string
          tenant_name: string
        
          ends_time?: string | null
          event_summary?: string | null
          location_address?: string | null
          location_name?: string | null
          program_name?: string | null
          role_type?: string | null
          special_notes?: string | null
          starts_time?: string | null
        
          confirmed_at?: string | null
          confirmed_by?: string | null
          guide_note?: string | null
          map_image_path?: string | null
          map_url?: string | null
          sent_at?: string | null
          signed_at?: string | null
          status?: string
        
          account_holder?: string | null
          account_last4?: string | null
          bank_name?: string | null
          payment_due_note?: string | null
          payment_type?: string | null
          submission_docs?: string | null
          session_name?: string | null
          position_code?: string | null
          schedule_text?: string | null

          is_practice?: boolean
          letter_token_hash?: string | null
          letter_token_issued_at?: string | null
          letter_opened_at?: string | null
          signer_name?: string | null
        }
        Update: {
          accepted_at?: string
          created_at?: string
          engagement_id?: string
          expert_id?: string
          expert_name?: string
          fee_amount?: number | null
          has_signature?: boolean
          id?: string
          letter_no?: string
          project_name?: string | null
          role_description?: string
          seal_path?: string | null
          signature_path?: string | null
          signed_via?: string
          signer_ip?: string | null
          starts_on?: string | null
          ends_on?: string | null
          tenant_id?: string
          tenant_name?: string
        
          ends_time?: string | null
          event_summary?: string | null
          location_address?: string | null
          location_name?: string | null
          program_name?: string | null
          role_type?: string | null
          special_notes?: string | null
          starts_time?: string | null
        
          confirmed_at?: string | null
          confirmed_by?: string | null
          guide_note?: string | null
          map_image_path?: string | null
          map_url?: string | null
          sent_at?: string | null
          signed_at?: string | null
          status?: string
        
          account_holder?: string | null
          account_last4?: string | null
          bank_name?: string | null
          payment_due_note?: string | null
          payment_type?: string | null
          submission_docs?: string | null
          session_name?: string | null
          position_code?: string | null
          schedule_text?: string | null

          is_practice?: boolean
          letter_token_hash?: string | null
          letter_token_issued_at?: string | null
          letter_opened_at?: string | null
          signer_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "engagement_acceptances_engagement_id_fkey"
            columns: ["engagement_id"]
            isOneToOne: true
            referencedRelation: "expert_engagements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "engagement_acceptances_expert_id_fkey"
            columns: ["expert_id"]
            isOneToOne: false
            referencedRelation: "experts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "engagement_acceptances_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      engagement_cancellations: {
        Row: {
          canceled_at: string
          canceled_by: string | null
          created_at: string
          engagement_id: string
          expert_id: string
          id: string
          is_practice: boolean
          is_urgent: boolean
          prior_status: string
          project_id: string | null
          reason: string | null
          tenant_id: string
        }
        Insert: {
          canceled_at?: string
          canceled_by?: string | null
          created_at?: string
          engagement_id: string
          expert_id: string
          id?: string
          is_practice?: boolean
          is_urgent?: boolean
          prior_status: string
          project_id?: string | null
          reason?: string | null
          tenant_id: string
        }
        Update: {
          canceled_at?: string
          canceled_by?: string | null
          created_at?: string
          engagement_id?: string
          expert_id?: string
          id?: string
          is_practice?: boolean
          is_urgent?: boolean
          prior_status?: string
          project_id?: string | null
          reason?: string | null
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "engagement_cancellations_canceled_by_fkey"
            columns: ["canceled_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "engagement_cancellations_engagement_id_fkey"
            columns: ["engagement_id"]
            isOneToOne: true
            referencedRelation: "expert_engagements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "engagement_cancellations_expert_id_fkey"
            columns: ["expert_id"]
            isOneToOne: false
            referencedRelation: "experts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "engagement_cancellations_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "engagement_cancellations_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      engagement_bundles: {
        Row: {
          created_at: string
          created_by: string | null
          expert_id: string
          id: string
          is_practice: boolean
          project_id: string | null
          responded_at: string | null
          status: string
          tenant_id: string
          token_expires_at: string
          token_hash: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          expert_id: string
          id?: string
          is_practice?: boolean
          project_id?: string | null
          responded_at?: string | null
          status?: string
          tenant_id: string
          token_expires_at: string
          token_hash: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          expert_id?: string
          id?: string
          is_practice?: boolean
          project_id?: string | null
          responded_at?: string | null
          status?: string
          tenant_id?: string
          token_expires_at?: string
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "engagement_bundles_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "engagement_bundles_expert_id_fkey"
            columns: ["expert_id"]
            isOneToOne: false
            referencedRelation: "experts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "engagement_bundles_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "engagement_bundles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      expert_documents: {
        Row: {
          conversion_attempts: number
          conversion_error: string | null
          conversion_requested_at: string | null
          conversion_status: string
          converted_from_document_id: string | null
          created_at: string
          destroyed_at: string | null
          document_type: string
          expert_id: string
          file_name: string
          file_size_bytes: number | null
          id: string
          mime_type: string | null
          status: string
          storage_path: string
          updated_at: string
          uploaded_by_tenant_id: string | null
        }
        Insert: {
          conversion_attempts?: number
          conversion_error?: string | null
          conversion_requested_at?: string | null
          conversion_status?: string
          converted_from_document_id?: string | null
          created_at?: string
          destroyed_at?: string | null
          document_type: string
          expert_id: string
          file_name: string
          file_size_bytes?: number | null
          id?: string
          mime_type?: string | null
          status?: string
          storage_path: string
          updated_at?: string
          uploaded_by_tenant_id?: string | null
        }
        Update: {
          conversion_attempts?: number
          conversion_error?: string | null
          conversion_requested_at?: string | null
          conversion_status?: string
          converted_from_document_id?: string | null
          created_at?: string
          destroyed_at?: string | null
          document_type?: string
          expert_id?: string
          file_name?: string
          file_size_bytes?: number | null
          id?: string
          mime_type?: string | null
          status?: string
          storage_path?: string
          updated_at?: string
          uploaded_by_tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "expert_documents_converted_from_document_id_fkey"
            columns: ["converted_from_document_id"]
            isOneToOne: false
            referencedRelation: "expert_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expert_documents_expert_id_fkey"
            columns: ["expert_id"]
            isOneToOne: false
            referencedRelation: "experts"
            referencedColumns: ["id"]
          },
        ]
      }
      expert_engagements: {
        Row: {
          is_practice: boolean
          bundle_id: string | null
          created_at: string
          ends_on: string | null
          ends_time: string | null
          event_summary: string | null
          expert_id: string
          fee_amount: number | null
          id: string
          location_address: string | null
          location_name: string | null
          message: string | null
          program_name: string | null
          project_id: string | null
          requested_by: string | null
          responded_at: string | null
          response_note: string | null
          role_description: string
          role_type: string | null
          special_notes: string | null
          starts_on: string | null
          starts_time: string | null
          status: string
          tenant_id: string
          token_expires_at: string
          token_hash: string
          updated_at: string
          session_name: string | null
          position_code: string | null
          schedule_text: string | null
          completed_at: string | null
          completed_by: string | null
        }
        Insert: {
          completed_at?: string | null
          completed_by?: string | null
          is_practice?: boolean
          bundle_id?: string | null
          created_at?: string
          ends_on?: string | null
          ends_time?: string | null
          event_summary?: string | null
          expert_id: string
          fee_amount?: number | null
          id?: string
          location_address?: string | null
          location_name?: string | null
          message?: string | null
          program_name?: string | null
          project_id?: string | null
          requested_by?: string | null
          responded_at?: string | null
          response_note?: string | null
          role_description: string
          role_type?: string | null
          special_notes?: string | null
          starts_on?: string | null
          starts_time?: string | null
          status?: string
          tenant_id: string
          token_expires_at: string
          token_hash: string
          updated_at?: string
          session_name?: string | null
          position_code?: string | null
          schedule_text?: string | null
        }
        Update: {
          completed_at?: string | null
          completed_by?: string | null
          is_practice?: boolean
          bundle_id?: string | null
          created_at?: string
          ends_on?: string | null
          ends_time?: string | null
          event_summary?: string | null
          expert_id?: string
          fee_amount?: number | null
          id?: string
          location_address?: string | null
          location_name?: string | null
          message?: string | null
          program_name?: string | null
          project_id?: string | null
          requested_by?: string | null
          responded_at?: string | null
          response_note?: string | null
          role_description?: string
          role_type?: string | null
          special_notes?: string | null
          starts_on?: string | null
          starts_time?: string | null
          status?: string
          tenant_id?: string
          token_expires_at?: string
          token_hash?: string
          updated_at?: string
          session_name?: string | null
          position_code?: string | null
          schedule_text?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "expert_engagements_expert_id_fkey"
            columns: ["expert_id"]
            isOneToOne: false
            referencedRelation: "experts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expert_engagements_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expert_engagements_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expert_engagements_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      expert_evaluations: {
        Row: {
          is_practice: boolean
          created_at: string
          engagement_id: string | null
          evaluator_user_id: string | null
          expert_id: string
          id: string
          project_id: string
          reason: string | null
          score: number
          tenant_id: string
          updated_at: string
          slot_id: string | null
          satisfaction: number | null
          memo: string | null
        }
        Insert: {
          is_practice?: boolean
          created_at?: string
          engagement_id?: string | null
          evaluator_user_id?: string | null
          expert_id: string
          id?: string
          project_id: string
          reason?: string | null
          score: number
          tenant_id: string
          updated_at?: string
          slot_id?: string | null
          satisfaction?: number | null
          memo?: string | null
        }
        Update: {
          is_practice?: boolean
          created_at?: string
          engagement_id?: string | null
          evaluator_user_id?: string | null
          expert_id?: string
          id?: string
          project_id?: string
          reason?: string | null
          score?: number
          tenant_id?: string
          updated_at?: string
          slot_id?: string | null
          satisfaction?: number | null
          memo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "expert_evaluations_engagement_id_fkey"
            columns: ["engagement_id"]
            isOneToOne: false
            referencedRelation: "expert_engagements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expert_evaluations_expert_id_fkey"
            columns: ["expert_id"]
            isOneToOne: false
            referencedRelation: "experts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expert_evaluations_evaluator_user_id_fkey"
            columns: ["evaluator_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expert_evaluations_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expert_evaluations_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      expert_invitations: {
        Row: {
          completed_at: string | null
          completed_expert_id: string | null
          created_at: string
          created_by: string | null
          expires_at: string
          id: string
          invited_name: string | null
          invited_phone: string | null
          status: string
          tenant_id: string
          token_hash: string
          updated_at: string
        }
        Insert: {
          completed_at?: string | null
          completed_expert_id?: string | null
          created_at?: string
          created_by?: string | null
          expires_at: string
          id?: string
          invited_name?: string | null
          invited_phone?: string | null
          status?: string
          tenant_id: string
          token_hash: string
          updated_at?: string
        }
        Update: {
          completed_at?: string | null
          completed_expert_id?: string | null
          created_at?: string
          created_by?: string | null
          expires_at?: string
          id?: string
          invited_name?: string | null
          invited_phone?: string | null
          status?: string
          tenant_id?: string
          token_hash?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "expert_invitations_completed_expert_id_fkey"
            columns: ["completed_expert_id"]
            isOneToOne: false
            referencedRelation: "experts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expert_invitations_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      expert_payment_batches: {
        Row: {
          is_practice: boolean
          approval_id: string | null
          confirmed_at: string | null
          created_at: string
          created_by: string | null
          id: string
          last_rejection_note: string | null
          paid_at: string | null
          project_id: string | null
          status: string
          tenant_id: string
          title: string
          total_gross: number
          total_net: number
          total_withholding: number
          updated_at: string
        }
        Insert: {
          is_practice?: boolean
          approval_id?: string | null
          confirmed_at?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          last_rejection_note?: string | null
          paid_at?: string | null
          project_id?: string | null
          status?: string
          tenant_id: string
          title: string
          total_gross?: number
          total_net?: number
          total_withholding?: number
          updated_at?: string
        }
        Update: {
          is_practice?: boolean
          approval_id?: string | null
          confirmed_at?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          last_rejection_note?: string | null
          paid_at?: string | null
          project_id?: string | null
          status?: string
          tenant_id?: string
          title?: string
          total_gross?: number
          total_net?: number
          total_withholding?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "expert_payment_batches_approval_id_fkey"
            columns: ["approval_id"]
            isOneToOne: false
            referencedRelation: "approvals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expert_payment_batches_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expert_payment_batches_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expert_payment_batches_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      expert_payment_items: {
        Row: {
          batch_id: string
          created_at: string
          engagement_id: string
          expert_id: string
          gross_amount: number
          id: string
          net_amount: number
          payment_type: string
          tenant_id: string
          updated_at: string
          withholding_amount: number
        }
        Insert: {
          batch_id: string
          created_at?: string
          engagement_id: string
          expert_id: string
          gross_amount: number
          id?: string
          net_amount: number
          payment_type: string
          tenant_id: string
          updated_at?: string
          withholding_amount: number
        }
        Update: {
          batch_id?: string
          created_at?: string
          engagement_id?: string
          expert_id?: string
          gross_amount?: number
          id?: string
          net_amount?: number
          payment_type?: string
          tenant_id?: string
          updated_at?: string
          withholding_amount?: number
        }
        Relationships: [
          {
            foreignKeyName: "expert_payment_items_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "expert_payment_batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expert_payment_items_engagement_id_fkey"
            columns: ["engagement_id"]
            isOneToOne: false
            referencedRelation: "expert_engagements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expert_payment_items_expert_id_fkey"
            columns: ["expert_id"]
            isOneToOne: false
            referencedRelation: "experts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expert_payment_items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      expert_tax_profiles: {
        Row: {
          business_registration_number: string | null
          created_at: string
          expert_id: string
          id: string
          payment_type: string | null
          updated_at: string
        }
        Insert: {
          business_registration_number?: string | null
          created_at?: string
          expert_id: string
          id?: string
          payment_type?: string | null
          updated_at?: string
        }
        Update: {
          business_registration_number?: string | null
          created_at?: string
          expert_id?: string
          id?: string
          payment_type?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "expert_tax_profiles_expert_id_fkey"
            columns: ["expert_id"]
            isOneToOne: true
            referencedRelation: "experts"
            referencedColumns: ["id"]
          },
        ]
      }
      expert_tenant_links: {
        Row: {
          is_practice: boolean
          accepted_at: string | null
          created_at: string
          engaged_at: string | null
          expert_id: string
          id: string
          relation_source: string
          requested_at: string
          revoked_at: string | null
          status: string
          tenant_id: string
          updated_at: string
        }
        Insert: {
          is_practice?: boolean
          accepted_at?: string | null
          created_at?: string
          engaged_at?: string | null
          expert_id: string
          id?: string
          relation_source?: string
          requested_at?: string
          revoked_at?: string | null
          status?: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          is_practice?: boolean
          accepted_at?: string | null
          created_at?: string
          engaged_at?: string | null
          expert_id?: string
          id?: string
          relation_source?: string
          requested_at?: string
          revoked_at?: string | null
          status?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "expert_tenant_links_expert_id_fkey"
            columns: ["expert_id"]
            isOneToOne: false
            referencedRelation: "experts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expert_tenant_links_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      expert_tenant_tags: {
        Row: {
          is_practice: boolean
          id: string
          tenant_id: string
          expert_id: string
          tag: string
          note: string | null
          created_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          is_practice?: boolean
          id?: string
          tenant_id: string
          expert_id: string
          tag: string
          note?: string | null
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          is_practice?: boolean
          id?: string
          tenant_id?: string
          expert_id?: string
          tag?: string
          note?: string | null
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      help_feedback: {
        Row: {
          admin_note: string | null
          created_at: string
          id: string
          is_practice: boolean
          kind: string
          path: string | null
          status: string
          summary: string
          tenant_id: string
          title: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          admin_note?: string | null
          created_at?: string
          id?: string
          is_practice?: boolean
          kind: string
          path?: string | null
          status?: string
          summary: string
          tenant_id: string
          title: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          admin_note?: string | null
          created_at?: string
          id?: string
          is_practice?: boolean
          kind?: string
          path?: string | null
          status?: string
          summary?: string
          tenant_id?: string
          title?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      user_tour_acks: {
        Row: {
          acked_at: string
          tour_key: string
          user_id: string
        }
        Insert: {
          acked_at?: string
          tour_key: string
          user_id: string
        }
        Update: {
          acked_at?: string
          tour_key?: string
          user_id?: string
        }
        Relationships: []
      }
      expert_reviews: {
        Row: {
          is_practice: boolean
          id: string
          tenant_id: string
          expert_id: string
          project_id: string | null
          body: string
          author_user_id: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          is_practice?: boolean
          id?: string
          tenant_id: string
          expert_id: string
          project_id?: string | null
          body: string
          author_user_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          is_practice?: boolean
          id?: string
          tenant_id?: string
          expert_id?: string
          project_id?: string | null
          body?: string
          author_user_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      experts: {
        Row: {
          is_active: boolean
          deactivated_at: string | null
          deactivation_note: string | null
          is_practice: boolean
          auth_user_id: string | null
          bio: string | null
          career_years: number | null
          created_at: string
          degree_certifications: string | null
          degree_level: string | null
          degree_major: string | null
          email: string | null
          expertise_other: string | null
          id: string
          name: string
          phone: string
          region: string | null
          secondary_phone: string | null
          specialty: string | null
          updated_at: string
          organization: string | null
          job_title: string | null
          birth_year: number | null
        }
        Insert: {
          is_active?: boolean
          deactivated_at?: string | null
          deactivation_note?: string | null
          is_practice?: boolean
          auth_user_id?: string | null
          bio?: string | null
          career_years?: number | null
          birth_year?: number | null
          created_at?: string
          degree_certifications?: string | null
          degree_level?: string | null
          degree_major?: string | null
          email?: string | null
          expertise_other?: string | null
          id?: string
          name: string
          phone: string
          region?: string | null
          secondary_phone?: string | null
          specialty?: string | null
          updated_at?: string
          organization?: string | null
          job_title?: string | null
        }
        Update: {
          is_active?: boolean
          deactivated_at?: string | null
          deactivation_note?: string | null
          is_practice?: boolean
          auth_user_id?: string | null
          bio?: string | null
          career_years?: number | null
          created_at?: string
          degree_certifications?: string | null
          degree_level?: string | null
          degree_major?: string | null
          email?: string | null
          expertise_other?: string | null
          id?: string
          name?: string
          phone?: string
          region?: string | null
          secondary_phone?: string | null
          specialty?: string | null
          updated_at?: string
          organization?: string | null
          job_title?: string | null
          birth_year?: number | null
        }
        Relationships: []
      }
      expertise_fields: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          name: string
          sort_order: number
        }
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          sort_order?: number
        }
        Relationships: []
      }
      expert_expertise_fields: {
        Row: {
          created_at: string
          expert_id: string
          field_id: string
        }
        Insert: {
          created_at?: string
          expert_id: string
          field_id: string
        }
        Update: {
          created_at?: string
          expert_id?: string
          field_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "expert_expertise_fields_expert_id_fkey"
            columns: ["expert_id"]
            isOneToOne: false
            referencedRelation: "experts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expert_expertise_fields_field_id_fkey"
            columns: ["field_id"]
            isOneToOne: false
            referencedRelation: "expertise_fields"
            referencedColumns: ["id"]
          },
        ]
      }
      slot_mentees: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          is_practice: boolean
          item_name: string | null
          mentee_type: string | null
          name: string
          org_name: string
          position_title: string | null
          slot_id: string
          sort_order: number
          tenant_id: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          is_practice?: boolean
          item_name?: string | null
          mentee_type?: string | null
          name: string
          org_name: string
          position_title?: string | null
          slot_id: string
          sort_order?: number
          tenant_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          is_practice?: boolean
          item_name?: string | null
          mentee_type?: string | null
          name?: string
          org_name?: string
          position_title?: string | null
          slot_id?: string
          sort_order?: number
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "slot_mentees_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "slot_mentees_slot_id_fkey"
            columns: ["slot_id"]
            isOneToOne: false
            referencedRelation: "engagement_slots"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "slot_mentees_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenant_session_fields: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          is_active: boolean
          name: string
          tenant_id: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          name: string
          tenant_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          name?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tenant_session_fields_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tenant_session_fields_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenant_recruit_fields: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          name: string
          sort_order: number
          tenant_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          sort_order?: number
          tenant_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          sort_order?: number
          tenant_id?: string
        }
        Relationships: []
      }
      expert_tenant_recruit_fields: {
        Row: {
          created_at: string
          created_by: string | null
          expert_id: string
          field_id: string
          tenant_id: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          expert_id: string
          field_id: string
          tenant_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          expert_id?: string
          field_id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "expert_tenant_recruit_fields_field_id_fkey"
            columns: ["field_id"]
            isOneToOne: false
            referencedRelation: "tenant_recruit_fields"
            referencedColumns: ["id"]
          },
        ]
      }
      expert_rating_logs: {
        Row: {
          created_at: string
          created_by: string | null
          expert_id: string
          id: string
          kind: string
          note: string | null
          tenant_id: string
          value: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          expert_id: string
          id?: string
          kind: string
          note?: string | null
          tenant_id: string
          value: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          expert_id?: string
          id?: string
          kind?: string
          note?: string | null
          tenant_id?: string
          value?: string
        }
        Relationships: [
          {
            foreignKeyName: "expert_rating_logs_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expert_rating_logs_expert_id_fkey"
            columns: ["expert_id"]
            isOneToOne: false
            referencedRelation: "experts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expert_rating_logs_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      expert_tenant_notes: {
        Row: {
          body: string
          created_at: string
          created_by: string | null
          expert_id: string
          id: string
          tenant_id: string
        }
        Insert: {
          body: string
          created_at?: string
          created_by?: string | null
          expert_id: string
          id?: string
          tenant_id: string
        }
        Update: {
          body?: string
          created_at?: string
          created_by?: string | null
          expert_id?: string
          id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "expert_tenant_notes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expert_tenant_notes_expert_id_fkey"
            columns: ["expert_id"]
            isOneToOne: false
            referencedRelation: "experts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expert_tenant_notes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      expert_tenant_profiles: {
        Row: {
          created_at: string
          expert_id: string
          id: string
          internal_code: string | null
          memo: string | null
          rating: number | null
          tenant_id: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          created_at?: string
          expert_id: string
          id?: string
          internal_code?: string | null
          memo?: string | null
          rating?: number | null
          tenant_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          expert_id?: string
          id?: string
          internal_code?: string | null
          memo?: string | null
          rating?: number | null
          tenant_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      expert_certificates: {
        Row: {
          cert_name: string | null
          created_at: string
          document_id: string
          expert_id: string
          id: string
          issued_on: string | null
          issuer: string | null
          note: string | null
          updated_at: string
        }
        Insert: {
          cert_name?: string | null
          created_at?: string
          document_id: string
          expert_id: string
          id?: string
          issued_on?: string | null
          issuer?: string | null
          note?: string | null
          updated_at?: string
        }
        Update: {
          cert_name?: string | null
          created_at?: string
          document_id?: string
          expert_id?: string
          id?: string
          issued_on?: string | null
          issuer?: string | null
          note?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "expert_certificates_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "expert_documents"
            referencedColumns: ["id"]
          },
        ]
      }
      expert_bank_accounts: {
        Row: {
          account_holder: string | null
          account_last4: string | null
          account_number_enc: string | null
          bank_name: string | null
          expert_id: string
          updated_at: string
        }
        Insert: {
          account_holder?: string | null
          account_last4?: string | null
          account_number_enc?: string | null
          bank_name?: string | null
          expert_id: string
          updated_at?: string
        }
        Update: {
          account_holder?: string | null
          account_last4?: string | null
          account_number_enc?: string | null
          bank_name?: string | null
          expert_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "expert_bank_accounts_expert_id_fkey"
            columns: ["expert_id"]
            isOneToOne: true
            referencedRelation: "experts"
            referencedColumns: ["id"]
          },
        ]
      }
      expert_external_sends: {
        Row: {
          created_at: string
          document_ids: string[]
          document_types: string[]
          event_name: string | null
          expert_id: string
          expires_at: string
          id: string
          memo: string | null
          opened_at: string | null
          org_name: string | null
          recipient_email: string
          recipient_name: string | null
          sent_at: string
          status: string
          token_hash: string
        }
        Insert: {
          created_at?: string
          document_ids: string[]
          document_types: string[]
          event_name?: string | null
          expert_id: string
          expires_at: string
          id?: string
          memo?: string | null
          opened_at?: string | null
          org_name?: string | null
          recipient_email: string
          recipient_name?: string | null
          sent_at?: string
          status?: string
          token_hash: string
        }
        Update: {
          created_at?: string
          document_ids?: string[]
          document_types?: string[]
          event_name?: string | null
          expert_id?: string
          expires_at?: string
          id?: string
          memo?: string | null
          opened_at?: string | null
          org_name?: string | null
          recipient_email?: string
          recipient_name?: string | null
          sent_at?: string
          status?: string
          token_hash?: string
        }
        Relationships: []
      }
      expert_notifications: {
        Row: {
          body: string | null
          category: string
          created_at: string
          expert_id: string
          id: string
          link: string | null
          metadata: Json
          read_at: string | null
          tenant_name: string | null
          title: string
        }
        Insert: {
          body?: string | null
          category: string
          created_at?: string
          expert_id: string
          id?: string
          link?: string | null
          metadata?: Json
          read_at?: string | null
          tenant_name?: string | null
          title: string
        }
        Update: {
          body?: string | null
          category?: string
          created_at?: string
          expert_id?: string
          id?: string
          link?: string | null
          metadata?: Json
          read_at?: string | null
          tenant_name?: string | null
          title?: string
        }
        Relationships: []
      }
      expert_external_schedules: {
        Row: {
          all_day: boolean
          created_at: string
          ends_at: string | null
          expert_id: string
          id: string
          location: string | null
          memo: string | null
          org_name: string | null
          shared_with_tenants: boolean
          starts_at: string
          title: string
          updated_at: string
        }
        Insert: {
          all_day?: boolean
          created_at?: string
          ends_at?: string | null
          expert_id: string
          id?: string
          location?: string | null
          memo?: string | null
          org_name?: string | null
          shared_with_tenants?: boolean
          starts_at: string
          title: string
          updated_at?: string
        }
        Update: {
          all_day?: boolean
          created_at?: string
          ends_at?: string | null
          expert_id?: string
          id?: string
          location?: string | null
          memo?: string | null
          org_name?: string | null
          shared_with_tenants?: boolean
          starts_at?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      expert_support_tickets: {
        Row: {
          created_at: string
          expert_id: string
          id: string
          status: string
          subject: string
          target: string
          target_tenant_id: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          expert_id: string
          id?: string
          status?: string
          subject: string
          target?: string
          target_tenant_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          expert_id?: string
          id?: string
          status?: string
          subject?: string
          target?: string
          target_tenant_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      expert_support_ticket_messages: {
        Row: {
          author_auth_user_id: string | null
          author_type: string
          body: string
          created_at: string
          id: string
          ticket_id: string
        }
        Insert: {
          author_auth_user_id?: string | null
          author_type: string
          body: string
          created_at?: string
          id?: string
          ticket_id: string
        }
        Update: {
          author_auth_user_id?: string | null
          author_type?: string
          body?: string
          created_at?: string
          id?: string
          ticket_id?: string
        }
        Relationships: []
      }
      expert_rrn_keys: {
        Row: {
          alg: string
          created_at: string
          expert_id: string
          kdf_params: Json
          kdf_salt: string
          public_key_jwk: Json
          updated_at: string
          wrap_iv: string
          wrapped_private_key: string
        }
        Insert: {
          alg?: string
          created_at?: string
          expert_id: string
          kdf_params: Json
          kdf_salt: string
          public_key_jwk: Json
          updated_at?: string
          wrap_iv: string
          wrapped_private_key: string
        }
        Update: {
          alg?: string
          created_at?: string
          expert_id?: string
          kdf_params?: Json
          kdf_salt?: string
          public_key_jwk?: Json
          updated_at?: string
          wrap_iv?: string
          wrapped_private_key?: string
        }
        Relationships: []
      }
      expert_send_body_presets: {
        Row: {
          body: string
          created_at: string
          expert_id: string
          id: string
          label: string
        }
        Insert: {
          body: string
          created_at?: string
          expert_id: string
          id?: string
          label: string
        }
        Update: {
          body?: string
          created_at?: string
          expert_id?: string
          id?: string
          label?: string
        }
        Relationships: []
      }
      expert_public_profiles: {
        Row: {
          created_at: string
          expert_id: string
          handle: string
          headline: string | null
          id: string
          intro: string | null
          is_public: boolean
          updated_at: string
          view_count: number
          visible_fields: Json
        }
        Insert: {
          created_at?: string
          expert_id: string
          handle: string
          headline?: string | null
          id?: string
          intro?: string | null
          is_public?: boolean
          updated_at?: string
          view_count?: number
          visible_fields?: Json
        }
        Update: {
          created_at?: string
          expert_id?: string
          handle?: string
          headline?: string | null
          id?: string
          intro?: string | null
          is_public?: boolean
          updated_at?: string
          view_count?: number
          visible_fields?: Json
        }
        Relationships: []
      }
      expert_portfolio_items: {
        Row: {
          created_at: string
          expert_id: string
          id: string
          is_public: boolean
          links: string[]
          org_name: string | null
          period: string | null
          role: string | null
          sort_order: number
          summary: string | null
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          expert_id: string
          id?: string
          is_public?: boolean
          links?: string[]
          org_name?: string | null
          period?: string | null
          role?: string | null
          sort_order?: number
          summary?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          expert_id?: string
          id?: string
          is_public?: boolean
          links?: string[]
          org_name?: string | null
          period?: string | null
          role?: string | null
          sort_order?: number
          summary?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      rrn_service_keys: {
        Row: {
          created_at: string
          id: number
          public_key_jwk: Json
        }
        Insert: {
          created_at?: string
          id?: number
          public_key_jwk: Json
        }
        Update: {
          created_at?: string
          id?: number
          public_key_jwk?: Json
        }
        Relationships: []
      }
      rrn_fragments_front: {
        Row: {
          alg: string
          created_at: string
          expert_id: string
          front_ciphertext: string
          id: string
          project_id: string | null
          purged_at: string | null
          tenant_id: string | null
          wrapped_dek: string
        }
        Insert: {
          alg?: string
          created_at?: string
          expert_id: string
          front_ciphertext: string
          id?: string
          project_id?: string | null
          purged_at?: string | null
          tenant_id?: string | null
          wrapped_dek: string
        }
        Update: {
          alg?: string
          created_at?: string
          expert_id?: string
          front_ciphertext?: string
          id?: string
          project_id?: string | null
          purged_at?: string | null
          tenant_id?: string | null
          wrapped_dek?: string
        }
        Relationships: []
      }
      tenant_rrn_keys: {
        Row: {
          alg: string
          created_at: string
          kdf_params: Json
          kdf_salt: string
          public_key_jwk: Json
          tenant_id: string
          updated_at: string | null
          wrap_iv: string
          wrapped_private_key: string
        }
        Insert: {
          alg?: string
          created_at?: string
          kdf_params: Json
          kdf_salt: string
          public_key_jwk: Json
          tenant_id: string
          updated_at?: string | null
          wrap_iv: string
          wrapped_private_key: string
        }
        Update: {
          alg?: string
          created_at?: string
          kdf_params?: Json
          kdf_salt?: string
          public_key_jwk?: Json
          tenant_id?: string
          updated_at?: string | null
          wrap_iv?: string
          wrapped_private_key?: string
        }
        Relationships: []
      }
      tax_access_grants: {
        Row: {
          created_at: string
          granted_by: string | null
          id: string
          revoked_at: string | null
          role_label: string | null
          tenant_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          granted_by?: string | null
          id?: string
          revoked_at?: string | null
          role_label?: string | null
          tenant_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          granted_by?: string | null
          id?: string
          revoked_at?: string | null
          role_label?: string | null
          tenant_id?: string
          user_id?: string
        }
        Relationships: []
      }
      tax_access_requests: {
        Row: {
          approval_id: string | null
          consumed_at: string | null
          created_at: string
          decided_at: string | null
          decided_by: string | null
          decision_note: string | null
          expert_id: string
          id: string
          is_over_limit: boolean
          over_limit_approved_by: string | null
          over_limit_reason: string | null
          project_id: string | null
          reason: string
          reauth_at: string | null
          requested_by: string | null
          status: string
          tenant_id: string
        }
        Insert: {
          approval_id?: string | null
          consumed_at?: string | null
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_note?: string | null
          expert_id: string
          id?: string
          is_over_limit?: boolean
          over_limit_approved_by?: string | null
          over_limit_reason?: string | null
          project_id?: string | null
          reason: string
          reauth_at?: string | null
          requested_by?: string | null
          status?: string
          tenant_id: string
        }
        Update: {
          approval_id?: string | null
          consumed_at?: string | null
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_note?: string | null
          expert_id?: string
          id?: string
          is_over_limit?: boolean
          over_limit_approved_by?: string | null
          over_limit_reason?: string | null
          project_id?: string | null
          reason?: string
          reauth_at?: string | null
          requested_by?: string | null
          status?: string
          tenant_id?: string
        }
        Relationships: []
      }
      tax_access_logs: {
        Row: {
          access_type: string
          accessed_at: string
          accessor_label: string | null
          created_at: string
          expert_id: string
          id: string
          is_over_limit: boolean
          over_limit_reason: string | null
          project_id: string | null
          project_name: string | null
          reason: string
          tenant_id: string | null
          tenant_name: string | null
        }
        Insert: {
          access_type?: string
          accessed_at?: string
          accessor_label?: string | null
          created_at?: string
          expert_id: string
          id?: string
          is_over_limit?: boolean
          over_limit_reason?: string | null
          project_id?: string | null
          project_name?: string | null
          reason: string
          tenant_id?: string | null
          tenant_name?: string | null
        }
        Update: {
          access_type?: string
          accessed_at?: string
          accessor_label?: string | null
          created_at?: string
          expert_id?: string
          id?: string
          is_over_limit?: boolean
          over_limit_reason?: string | null
          project_id?: string | null
          project_name?: string | null
          reason?: string
          tenant_id?: string | null
          tenant_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tax_access_logs_expert_id_fkey"
            columns: ["expert_id"]
            isOneToOne: false
            referencedRelation: "experts"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_inquiries: {
        Row: {
          marketing_consent_at: string | null
          privacy_consent_at: string | null
          terms_version: string | null
          company_name: string
          contact_name: string
          created_at: string
          email: string
          handled_by: string | null
          id: string
          inquiry_type: string
          message: string | null
          phone: string | null
          source: string | null
          status: string
          updated_at: string
        }
        Insert: {
          marketing_consent_at?: string | null
          privacy_consent_at?: string | null
          terms_version?: string | null
          company_name: string
          contact_name: string
          created_at?: string
          email: string
          handled_by?: string | null
          id?: string
          inquiry_type?: string
          message?: string | null
          phone?: string | null
          source?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          marketing_consent_at?: string | null
          privacy_consent_at?: string | null
          terms_version?: string | null
          company_name?: string
          contact_name?: string
          created_at?: string
          email?: string
          handled_by?: string | null
          id?: string
          inquiry_type?: string
          message?: string | null
          phone?: string | null
          source?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      module_onboarding_acks: {
        Row: {
          acked_at: string
          id: string
          module_key: string
          tenant_id: string
          user_id: string
        }
        Insert: {
          acked_at?: string
          id?: string
          module_key: string
          tenant_id: string
          user_id: string
        }
        Update: {
          acked_at?: string
          id?: string
          module_key?: string
          tenant_id?: string
          user_id?: string
        }
        Relationships: []
      }
      tenant_module_requests: {
        Row: {
          created_at: string
          decided_at: string | null
          decided_by: string | null
          decision_note: string | null
          id: string
          note: string | null
          requested_by: string | null
          requested_modules: Json
          status: string
          tenant_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_note?: string | null
          id?: string
          note?: string | null
          requested_by?: string | null
          requested_modules: Json
          status?: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_note?: string | null
          id?: string
          note?: string | null
          requested_by?: string | null
          requested_modules?: Json
          status?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      product_brief_editions: {
        Row: {
          content: Json
          edition: string
          generated_at: string
        }
        Insert: {
          content: Json
          edition: string
          generated_at?: string
        }
        Update: {
          content?: Json
          edition?: string
          generated_at?: string
        }
        Relationships: []
      }
      positions: {
        Row: {
          created_at: string
          id: string
          name: string
          sort_order: number
          tenant_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          sort_order?: number
          tenant_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          sort_order?: number
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "positions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      project_calendar_days: {
        Row: {
          created_at: string
          created_by: string | null
          day: string
          id: string
          is_practice: boolean
          project_id: string
          tenant_id: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          day: string
          id?: string
          is_practice?: boolean
          project_id: string
          tenant_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          day?: string
          id?: string
          is_practice?: boolean
          project_id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_calendar_days_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_calendar_days_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_calendar_days_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      project_lifecycle_steps: {
        Row: {
          assignee_user_id: string | null
          completed_at: string | null
          created_at: string
          due_on: string | null
          id: string
          project_id: string
          status: string
          step_no: number
          step_type: string
          tenant_id: string
          title: string
          updated_at: string
        }
        Insert: {
          assignee_user_id?: string | null
          completed_at?: string | null
          created_at?: string
          due_on?: string | null
          id?: string
          project_id: string
          status?: string
          step_no: number
          step_type: string
          tenant_id: string
          title: string
          updated_at?: string
        }
        Update: {
          assignee_user_id?: string | null
          completed_at?: string | null
          created_at?: string
          due_on?: string | null
          id?: string
          project_id?: string
          status?: string
          step_no?: number
          step_type?: string
          tenant_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_lifecycle_steps_assignee_user_id_fkey"
            columns: ["assignee_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_lifecycle_steps_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_lifecycle_steps_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      project_contributions: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          note: string | null
          percentage: number
          project_id: string
          tenant_id: string
          updated_at: string
          user_id: string
          slot_key: string | null
          role_label: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          note?: string | null
          percentage: number
          project_id: string
          tenant_id: string
          updated_at?: string
          user_id: string
          slot_key?: string | null
          role_label?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          note?: string | null
          percentage?: number
          project_id?: string
          tenant_id?: string
          updated_at?: string
          user_id?: string
          slot_key?: string | null
          role_label?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "project_contributions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_contributions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_contributions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      project_action_requests: {
        Row: {
          action_type: string
          consumed_at: string | null
          created_at: string
          decided_at: string | null
          decided_by: string | null
          decision_note: string | null
          id: string
          is_practice: boolean
          project_id: string
          request_note: string | null
          requested_by: string
          status: string
          target_id: string | null
          target_type: string
          tenant_id: string
        }
        Insert: {
          action_type: string
          consumed_at?: string | null
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_note?: string | null
          id?: string
          is_practice?: boolean
          project_id: string
          request_note?: string | null
          requested_by: string
          status?: string
          target_id?: string | null
          target_type: string
          tenant_id: string
        }
        Update: {
          action_type?: string
          consumed_at?: string | null
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_note?: string | null
          id?: string
          is_practice?: boolean
          project_id?: string
          request_note?: string | null
          requested_by?: string
          status?: string
          target_id?: string | null
          target_type?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_action_requests_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_assignments: {
        Row: {
          assigned_by: string | null
          created_at: string
          id: string
          project_id: string
          tenant_id: string
          user_id: string
          assignment_role: string
        }
        Insert: {
          assigned_by?: string | null
          created_at?: string
          id?: string
          project_id: string
          tenant_id: string
          user_id: string
          assignment_role?: string
        }
        Update: {
          assigned_by?: string | null
          created_at?: string
          id?: string
          project_id?: string
          tenant_id?: string
          user_id?: string
          assignment_role?: string
        }
        Relationships: []
      }
      project_categories: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          slug: string | null
          sort_order: number
          tenant_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          slug?: string | null
          sort_order?: number
          tenant_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          slug?: string | null
          sort_order?: number
          tenant_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      project_engagement_attachments: {
        Row: {
          id: string
          tenant_id: string
          project_id: string
          purpose: string
          scope: string
          expert_id: string | null
          file_name: string
          storage_path: string
          mime_type: string | null
          file_size_bytes: number | null
          uploaded_by: string | null
          created_at: string
          is_practice: boolean
        }
        Insert: {
          id?: string
          tenant_id: string
          project_id: string
          purpose: string
          scope: string
          expert_id?: string | null
          file_name: string
          storage_path: string
          mime_type?: string | null
          file_size_bytes?: number | null
          uploaded_by?: string | null
          created_at?: string
          is_practice?: boolean
        }
        Update: {
          id?: string
          tenant_id?: string
          project_id?: string
          purpose?: string
          scope?: string
          expert_id?: string | null
          file_name?: string
          storage_path?: string
          mime_type?: string | null
          file_size_bytes?: number | null
          uploaded_by?: string | null
          created_at?: string
          is_practice?: boolean
        }
        Relationships: []
      }
      projects: {
        Row: {
          host_org: string | null
          executor_org: string | null
          dday_date: string | null
          project_kind: string
          category_id: string | null
          is_practice: boolean
          business_year: number
          client_name: string | null
          closed_at: string | null
          closing_approval_id: string | null
          code: string | null
          created_at: string
          created_by: string | null
          description: string | null
          ends_on: string | null
          id: string
          name: string
          starts_on: string | null
          status: string
          tenant_id: string
          updated_at: string
        
          budget_amount: number | null

          engagement_stage: string
          engagement_plan_approval_id: string | null
          engagement_requested_at: string | null
          engagement_channel: string | null
          engagement_deadline: string | null
          acceptance_sent_at: string | null
          acceptance_channel: string | null
          settlement_approval_id: string | null
          settlement_reviewed_by: string | null
          settlement_reviewed_at: string | null
          settlement_note: string | null
          contribution_confirmed_at: string | null
          contribution_confirmed_by: string | null
          contract_type: string | null
        }
        Insert: {
          host_org?: string | null
          executor_org?: string | null
          dday_date?: string | null
          project_kind?: string
          category_id?: string | null
          is_practice?: boolean
          business_year: number
          client_name?: string | null
          closed_at?: string | null
          closing_approval_id?: string | null
          code?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          ends_on?: string | null
          id?: string
          name: string
          starts_on?: string | null
          status?: string
          tenant_id: string
          updated_at?: string
        
          budget_amount?: number | null

          engagement_stage?: string
          engagement_plan_approval_id?: string | null
          engagement_requested_at?: string | null
          engagement_channel?: string | null
          engagement_deadline?: string | null
          acceptance_sent_at?: string | null
          acceptance_channel?: string | null
          settlement_approval_id?: string | null
          settlement_reviewed_by?: string | null
          settlement_reviewed_at?: string | null
          settlement_note?: string | null
          contribution_confirmed_at?: string | null
          contribution_confirmed_by?: string | null
          contract_type?: string | null
        }
        Update: {
          host_org?: string | null
          executor_org?: string | null
          dday_date?: string | null
          project_kind?: string
          category_id?: string | null
          is_practice?: boolean
          business_year?: number
          client_name?: string | null
          closed_at?: string | null
          closing_approval_id?: string | null
          code?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          ends_on?: string | null
          id?: string
          name?: string
          starts_on?: string | null
          status?: string
          tenant_id?: string
          updated_at?: string
        
          budget_amount?: number | null

          engagement_stage?: string
          engagement_plan_approval_id?: string | null
          engagement_requested_at?: string | null
          engagement_channel?: string | null
          engagement_deadline?: string | null
          acceptance_sent_at?: string | null
          acceptance_channel?: string | null
          settlement_approval_id?: string | null
          settlement_reviewed_by?: string | null
          settlement_reviewed_at?: string | null
          settlement_note?: string | null
          contribution_confirmed_at?: string | null
          contribution_confirmed_by?: string | null
          contract_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "projects_closing_approval_id_fkey"
            columns: ["closing_approval_id"]
            isOneToOne: false
            referencedRelation: "approvals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      retention_policies: {
        Row: {
          created_at: string
          data_category: string
          id: string
          retention_days: number
          tenant_id: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          data_category: string
          id?: string
          retention_days: number
          tenant_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          data_category?: string
          id?: string
          retention_days?: number
          tenant_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "retention_policies_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      session_notice_templates: {
        Row: {
          id: string
          tenant_id: string
          name: string
          body: string
          is_active: boolean
          created_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          tenant_id: string
          name: string
          body: string
          is_active?: boolean
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          tenant_id?: string
          name?: string
          body?: string
          is_active?: boolean
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      session_notices: {
        Row: {
          id: string
          tenant_id: string
          project_id: string
          slot_id: string
          template_id: string | null
          body_template: string
          status: string
          scheduled_at: string | null
          sent_at: string | null
          batch_id: string | null
          recipient_count: number
          sent_count: number
          failed_count: number
          last_error: string | null
          created_by: string | null
          canceled_by: string | null
          canceled_at: string | null
          created_at: string
          updated_at: string
          expert_ids: string[] | null
        }
        Insert: {
          expert_ids?: string[] | null
          id?: string
          tenant_id: string
          project_id: string
          slot_id: string
          template_id?: string | null
          body_template: string
          status?: string
          scheduled_at?: string | null
          sent_at?: string | null
          batch_id?: string | null
          recipient_count?: number
          sent_count?: number
          failed_count?: number
          last_error?: string | null
          created_by?: string | null
          canceled_by?: string | null
          canceled_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          expert_ids?: string[] | null
          id?: string
          tenant_id?: string
          project_id?: string
          slot_id?: string
          template_id?: string | null
          body_template?: string
          status?: string
          scheduled_at?: string | null
          sent_at?: string | null
          batch_id?: string | null
          recipient_count?: number
          sent_count?: number
          failed_count?: number
          last_error?: string | null
          created_by?: string | null
          canceled_by?: string | null
          canceled_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      settlement_line_attachments: {
        Row: {
          created_at: string
          engagement_id: string
          file_name: string
          file_size_bytes: number | null
          id: string
          is_practice: boolean
          mime_type: string | null
          project_id: string
          storage_path: string
          tenant_id: string
          uploaded_by: string | null
        }
        Insert: {
          created_at?: string
          engagement_id: string
          file_name: string
          file_size_bytes?: number | null
          id?: string
          is_practice?: boolean
          mime_type?: string | null
          project_id: string
          storage_path: string
          tenant_id: string
          uploaded_by?: string | null
        }
        Update: {
          created_at?: string
          engagement_id?: string
          file_name?: string
          file_size_bytes?: number | null
          id?: string
          is_practice?: boolean
          mime_type?: string | null
          project_id?: string
          storage_path?: string
          tenant_id?: string
          uploaded_by?: string | null
        }
        Relationships: []
      }
      sms_logs: {
        Row: {
          batch_id: string | null
          body: string
          created_at: string
          engagement_ids: string[] | null
          error_message: string | null
          id: string
          message_type: string
          provider: string | null
          recipient_expert_id: string | null
          recipient_phone: string
          sent_by: string | null
          status: string
          tenant_id: string | null
        }
        Insert: {
          batch_id?: string | null
          body: string
          created_at?: string
          engagement_ids?: string[] | null
          error_message?: string | null
          id?: string
          message_type: string
          provider?: string | null
          recipient_expert_id?: string | null
          recipient_phone: string
          sent_by?: string | null
          status: string
          tenant_id?: string | null
        }
        Update: {
          batch_id?: string | null
          body?: string
          created_at?: string
          engagement_ids?: string[] | null
          error_message?: string | null
          id?: string
          message_type?: string
          provider?: string | null
          recipient_expert_id?: string | null
          recipient_phone?: string
          sent_by?: string | null
          status?: string
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sms_logs_recipient_expert_id_fkey"
            columns: ["recipient_expert_id"]
            isOneToOne: false
            referencedRelation: "experts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sms_logs_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      sms_send_batches: {
        Row: {
          body: string
          created_at: string
          created_by: string | null
          excluded_count: number
          failed_count: number
          id: string
          last_error: string | null
          message_type: string
          mms_image_id: string | null
          mms_image_name: string | null
          recipient_count: number
          scheduled_at: string | null
          sender_number: string | null
          sent_at: string | null
          sent_count: number
          status: string
          tenant_id: string
          title: string
          updated_at: string
        }
        Insert: {
          body: string
          created_at?: string
          created_by?: string | null
          excluded_count?: number
          failed_count?: number
          id?: string
          last_error?: string | null
          message_type: string
          mms_image_id?: string | null
          mms_image_name?: string | null
          recipient_count?: number
          scheduled_at?: string | null
          sender_number?: string | null
          sent_at?: string | null
          sent_count?: number
          status?: string
          tenant_id: string
          title: string
          updated_at?: string
        }
        Update: {
          body?: string
          created_at?: string
          created_by?: string | null
          excluded_count?: number
          failed_count?: number
          id?: string
          last_error?: string | null
          message_type?: string
          mms_image_id?: string | null
          mms_image_name?: string | null
          recipient_count?: number
          scheduled_at?: string | null
          sender_number?: string | null
          sent_at?: string | null
          sent_count?: number
          status?: string
          tenant_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sms_send_batches_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sms_send_batches_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      sms_send_batch_recipients: {
        Row: {
          batch_id: string
          created_at: string
          expert_id: string | null
          id: string
          name: string | null
          phone: string
          tenant_id: string
        }
        Insert: {
          batch_id: string
          created_at?: string
          expert_id?: string | null
          id?: string
          name?: string | null
          phone: string
          tenant_id: string
        }
        Update: {
          batch_id?: string
          created_at?: string
          expert_id?: string | null
          id?: string
          name?: string | null
          phone?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sms_send_batch_recipients_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "sms_send_batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sms_send_batch_recipients_expert_id_fkey"
            columns: ["expert_id"]
            isOneToOne: false
            referencedRelation: "experts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sms_send_batch_recipients_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tax_lockdown: {
        Row: {
          honeytoken_id: string | null
          id: string
          reason: string
          resolved_at: string | null
          resolved_by: string | null
          resolved_note: string | null
          triggered_at: string
          triggered_by_user: string | null
          triggered_tenant: string | null
        }
        Insert: {
          honeytoken_id?: string | null
          id?: string
          reason: string
          resolved_at?: string | null
          resolved_by?: string | null
          resolved_note?: string | null
          triggered_at?: string
          triggered_by_user?: string | null
          triggered_tenant?: string | null
        }
        Update: {
          honeytoken_id?: string | null
          id?: string
          reason?: string
          resolved_at?: string | null
          resolved_by?: string | null
          resolved_note?: string | null
          triggered_at?: string
          triggered_by_user?: string | null
          triggered_tenant?: string | null
        }
        Relationships: []
      }
      tax_rate_limits: {
        Row: {
          count: number
          created_at: string
          id: string
          locked_until: string | null
          subject_id: string
          subject_type: string
          window_start: string
        }
        Insert: {
          count?: number
          created_at?: string
          id?: string
          locked_until?: string | null
          subject_id: string
          subject_type: string
          window_start: string
        }
        Update: {
          count?: number
          created_at?: string
          id?: string
          locked_until?: string | null
          subject_id?: string
          subject_type?: string
          window_start?: string
        }
        Relationships: []
      }
      tax_project_grants: {
        Row: {
          created_at: string
          engagement_id: string | null
          expert_id: string
          expires_at: string | null
          front_id: string | null
          honeytoken_id: string | null
          id: string
          is_honeytoken: boolean
          project_id: string | null
          remaining_view_count: number | null
          status: string
          tenant_id: string
          updated_at: string
          wrap_alg: string | null
          wrapped_dek_for_tenant: string | null
        }
        Insert: {
          created_at?: string
          engagement_id?: string | null
          expert_id: string
          expires_at?: string | null
          front_id?: string | null
          honeytoken_id?: string | null
          id?: string
          is_honeytoken?: boolean
          project_id?: string | null
          remaining_view_count?: number | null
          status?: string
          tenant_id: string
          updated_at?: string
          wrap_alg?: string | null
          wrapped_dek_for_tenant?: string | null
        }
        Update: {
          created_at?: string
          engagement_id?: string | null
          expert_id?: string
          expires_at?: string | null
          front_id?: string | null
          honeytoken_id?: string | null
          id?: string
          is_honeytoken?: boolean
          project_id?: string | null
          remaining_view_count?: number | null
          status?: string
          tenant_id?: string
          updated_at?: string
          wrap_alg?: string | null
          wrapped_dek_for_tenant?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tax_project_grants_expert_id_fkey"
            columns: ["expert_id"]
            isOneToOne: false
            referencedRelation: "experts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tax_project_grants_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tax_project_grants_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenant_alerts: {
        Row: {
          body: string | null
          category: string
          created_at: string
          created_by: string | null
          dismissed_at: string | null
          dismissed_by: string | null
          id: string
          is_practice: boolean
          resource_id: string | null
          resource_type: string | null
          severity: string
          tenant_id: string
          title: string
        }
        Insert: {
          body?: string | null
          category: string
          created_at?: string
          created_by?: string | null
          dismissed_at?: string | null
          dismissed_by?: string | null
          id?: string
          is_practice?: boolean
          resource_id?: string | null
          resource_type?: string | null
          severity?: string
          tenant_id: string
          title: string
        }
        Update: {
          body?: string | null
          category?: string
          created_at?: string
          created_by?: string | null
          dismissed_at?: string | null
          dismissed_by?: string | null
          id?: string
          is_practice?: boolean
          resource_id?: string | null
          resource_type?: string | null
          severity?: string
          tenant_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "tenant_alerts_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tenant_alerts_dismissed_by_fkey"
            columns: ["dismissed_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tenant_alerts_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      auth_otp_routing: {
        Row: {
          created_at: string
          phone: string
          tenant_id: string
        }
        Insert: {
          created_at?: string
          phone: string
          tenant_id: string
        }
        Update: {
          created_at?: string
          phone?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "auth_otp_routing_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      plan_review_changes: {
        Row: {
          actor_user_id: string
          after_text: string | null
          approval_id: string
          before_text: string | null
          change_kind: string
          created_at: string
          expert_name: string | null
          id: string
          position_code: string | null
          project_id: string
          tenant_id: string
        }
        Insert: {
          actor_user_id: string
          after_text?: string | null
          approval_id: string
          before_text?: string | null
          change_kind: string
          created_at?: string
          expert_name?: string | null
          id?: string
          position_code?: string | null
          project_id: string
          tenant_id: string
        }
        Update: {
          actor_user_id?: string
          after_text?: string | null
          approval_id?: string
          before_text?: string | null
          change_kind?: string
          created_at?: string
          expert_name?: string | null
          id?: string
          position_code?: string | null
          project_id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "plan_review_changes_actor_user_id_fkey"
            columns: ["actor_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      tenant_message_templates: {
        Row: {
          body: string
          created_at: string
          id: string
          template_key: string
          tenant_id: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          body: string
          created_at?: string
          id?: string
          template_key: string
          tenant_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          template_key?: string
          tenant_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      tenant_sms_senders: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          label: string | null
          phone: string
          tenant_id: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          label?: string | null
          phone: string
          tenant_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          label?: string | null
          phone?: string
          tenant_id?: string
        }
        Relationships: []
      }
      tenant_sms_configs: {
        Row: {
          api_key_encrypted: string | null
          api_secret_encrypted: string | null
          created_at: string
          id: string
          is_active: boolean
          mode: string
          platform_access_granted_at: string | null
          provider: string
          sender_number: string
          tenant_id: string
          updated_at: string
        }
        Insert: {
          api_key_encrypted?: string | null
          api_secret_encrypted?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          mode?: string
          platform_access_granted_at?: string | null
          provider: string
          sender_number: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          api_key_encrypted?: string | null
          api_secret_encrypted?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          mode?: string
          platform_access_granted_at?: string | null
          provider?: string
          sender_number?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tenant_sms_configs_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenant_usage_metrics: {
        Row: {
          active_user_count: number
          created_at: string
          email_sent_count: number
          id: string
          metric_date: string
          project_count: number
          sms_sent_count: number
          storage_used_bytes: number
          tenant_id: string
          updated_at: string
        }
        Insert: {
          active_user_count?: number
          created_at?: string
          email_sent_count?: number
          id?: string
          metric_date: string
          project_count?: number
          sms_sent_count?: number
          storage_used_bytes?: number
          tenant_id: string
          updated_at?: string
        }
        Update: {
          active_user_count?: number
          created_at?: string
          email_sent_count?: number
          id?: string
          metric_date?: string
          project_count?: number
          sms_sent_count?: number
          storage_used_bytes?: number
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tenant_usage_metrics_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_join_requests: {
        Row: {
          created_at: string
          created_user_id: string | null
          decided_at: string | null
          decided_by: string | null
          decision_note: string | null
          department: string | null
          email: string
          id: string
          name: string
          note: string | null
          phone: string | null
          privacy_agreed_at: string
          status: string
          tenant_id: string
          terms_agreed_at: string
          terms_version: string
        }
        Insert: {
          created_at?: string
          created_user_id?: string | null
          decided_at?: string | null
          decided_by?: string | null
          decision_note?: string | null
          department?: string | null
          email: string
          id?: string
          name: string
          note?: string | null
          phone?: string | null
          privacy_agreed_at?: string
          status?: string
          tenant_id: string
          terms_agreed_at?: string
          terms_version: string
        }
        Update: {
          created_at?: string
          created_user_id?: string | null
          decided_at?: string | null
          decided_by?: string | null
          decision_note?: string | null
          department?: string | null
          email?: string
          id?: string
          name?: string
          note?: string | null
          phone?: string | null
          privacy_agreed_at?: string
          status?: string
          tenant_id?: string
          terms_agreed_at?: string
          terms_version?: string
        }
        Relationships: []
      }
      tenants: {
        Row: {
          address: string | null
          contact_phone: string | null
          industry: string | null
          privacy_officer_email: string | null
          privacy_officer_name: string | null
          privacy_officer_phone: string | null
          representative_name: string | null
          terms_agreed_at: string | null
          terms_version: string | null
          modules_changed_at: string | null
          brand_color: string | null
          business_registration_number: string | null
          contract_ends_on: string | null
          contract_started_on: string | null
          created_at: string
          feature_flags: Json
          id: string
          logo_url: string | null
          name: string
          plan_name: string | null
          slug: string
          status: string
          updated_at: string
        }
        Insert: {
          address?: string | null
          contact_phone?: string | null
          industry?: string | null
          privacy_officer_email?: string | null
          privacy_officer_name?: string | null
          privacy_officer_phone?: string | null
          representative_name?: string | null
          terms_agreed_at?: string | null
          terms_version?: string | null
          modules_changed_at?: string | null
          brand_color?: string | null
          business_registration_number?: string | null
          contract_ends_on?: string | null
          contract_started_on?: string | null
          created_at?: string
          feature_flags?: Json
          id?: string
          logo_url?: string | null
          name: string
          plan_name?: string | null
          slug: string
          status?: string
          updated_at?: string
        }
        Update: {
          address?: string | null
          contact_phone?: string | null
          industry?: string | null
          privacy_officer_email?: string | null
          privacy_officer_name?: string | null
          privacy_officer_phone?: string | null
          representative_name?: string | null
          terms_agreed_at?: string | null
          terms_version?: string | null
          modules_changed_at?: string | null
          brand_color?: string | null
          business_registration_number?: string | null
          contract_ends_on?: string | null
          contract_started_on?: string | null
          created_at?: string
          feature_flags?: Json
          id?: string
          logo_url?: string | null
          name?: string
          plan_name?: string | null
          slug?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      unsubscribe_tokens: {
        Row: {
          channel: string
          created_at: string
          email: string | null
          expert_id: string | null
          id: string
          phone: string | null
          tenant_id: string
          token_hash: string
        }
        Insert: {
          channel?: string
          created_at?: string
          email?: string | null
          expert_id?: string | null
          id?: string
          phone?: string | null
          tenant_id: string
          token_hash: string
        }
        Update: {
          channel?: string
          created_at?: string
          email?: string | null
          expert_id?: string | null
          id?: string
          phone?: string | null
          tenant_id?: string
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "unsubscribe_tokens_expert_id_fkey"
            columns: ["expert_id"]
            isOneToOne: false
            referencedRelation: "experts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "unsubscribe_tokens_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      travel_requests: {
        Row: {
          approval_id: string | null
          auto_source: string | null
          created_at: string
          destination: string | null
          distance_km: number
          fuel_cost: number
          fuel_efficiency_kmpl: number
          fuel_price_per_l: number
          fuel_type: string
          id: string
          note: string | null
          origin: string | null
          other_cost: number
          purpose: string
          requester_user_id: string
          round_trip: boolean
          tenant_id: string
          toll_cost: number
          total_cost: number
          travel_date: string | null
          updated_at: string
        }
        Insert: {
          approval_id?: string | null
          auto_source?: string | null
          created_at?: string
          destination?: string | null
          distance_km?: number
          fuel_cost?: number
          fuel_efficiency_kmpl?: number
          fuel_price_per_l?: number
          fuel_type?: string
          id?: string
          note?: string | null
          origin?: string | null
          other_cost?: number
          purpose: string
          requester_user_id: string
          round_trip?: boolean
          tenant_id: string
          toll_cost?: number
          total_cost?: number
          travel_date?: string | null
          updated_at?: string
        }
        Update: {
          approval_id?: string | null
          auto_source?: string | null
          created_at?: string
          destination?: string | null
          distance_km?: number
          fuel_cost?: number
          fuel_efficiency_kmpl?: number
          fuel_price_per_l?: number
          fuel_type?: string
          id?: string
          note?: string | null
          origin?: string | null
          other_cost?: number
          purpose?: string
          requester_user_id?: string
          round_trip?: boolean
          tenant_id?: string
          toll_cost?: number
          total_cost?: number
          travel_date?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "travel_requests_approval_id_fkey"
            columns: ["approval_id"]
            isOneToOne: false
            referencedRelation: "approvals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "travel_requests_requester_user_id_fkey"
            columns: ["requester_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "travel_requests_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenant_admin_grants: {
        Row: {
          id: string
          tenant_id: string
          user_id: string
          scope: string
          note: string | null
          granted_by: string | null
          granted_at: string
          revoked_by: string | null
          revoked_at: string | null
        }
        Insert: {
          id?: string
          tenant_id: string
          user_id: string
          scope: string
          note?: string | null
          granted_by?: string | null
          granted_at?: string
          revoked_by?: string | null
          revoked_at?: string | null
        }
        Update: {
          id?: string
          tenant_id?: string
          user_id?: string
          scope?: string
          note?: string | null
          granted_by?: string | null
          granted_at?: string
          revoked_by?: string | null
          revoked_at?: string | null
        }
        Relationships: []
      }
      tenant_exec_overrides: {
        Row: {
          tenant_id: string
          feature: string
          min_grade: string
          updated_by: string | null
          updated_at: string
        }
        Insert: {
          tenant_id: string
          feature: string
          min_grade: string
          updated_by?: string | null
          updated_at?: string
        }
        Update: {
          tenant_id?: string
          feature?: string
          min_grade?: string
          updated_by?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      tenant_assignment_role_rules: {
        Row: {
          tenant_id: string
          assignment_role: string
          min_grade: string
          updated_by: string | null
          updated_at: string
        }
        Insert: {
          tenant_id: string
          assignment_role: string
          min_grade: string
          updated_by?: string | null
          updated_at?: string
        }
        Update: {
          tenant_id?: string
          assignment_role?: string
          min_grade?: string
          updated_by?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      engagement_events: {
        Row: {
          id: string
          tenant_id: string
          engagement_id: string
          event_type: string
          actor_label: string
          actor_kind: string
          note: string | null
          is_practice: boolean
          created_at: string
        }
        Insert: {
          id?: string
          tenant_id: string
          engagement_id: string
          event_type: string
          actor_label: string
          actor_kind?: string
          note?: string | null
          is_practice?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          tenant_id?: string
          engagement_id?: string
          event_type?: string
          actor_label?: string
          actor_kind?: string
          note?: string | null
          is_practice?: boolean
          created_at?: string
        }
        Relationships: []
      }
      tenant_exec_grants: {
        Row: {
          tenant_id: string
          feature: string
          user_id: string
          created_by: string | null
          created_at: string
        }
        Insert: {
          tenant_id: string
          feature: string
          user_id: string
          created_by?: string | null
          created_at?: string
        }
        Update: {
          tenant_id?: string
          feature?: string
          user_id?: string
          created_by?: string | null
          created_at?: string
        }
        Relationships: []
      }
      users: {
        Row: {
          joined_via: string
          terms_agreed_at: string | null
          terms_version: string | null
          created_at: string
          department: string | null
          email: string
          id: string
          is_active: boolean
          name: string
          phone: string | null
          position_id: string | null
          role: string
          tenant_id: string
          updated_at: string
          grade: string
        }
        Insert: {
          joined_via?: string
          terms_agreed_at?: string | null
          terms_version?: string | null
          created_at?: string
          department?: string | null
          email: string
          id: string
          is_active?: boolean
          name: string
          phone?: string | null
          position_id?: string | null
          role?: string
          tenant_id: string
          updated_at?: string
          grade?: string
        }
        Update: {
          joined_via?: string
          terms_agreed_at?: string | null
          terms_version?: string | null
          created_at?: string
          department?: string | null
          email?: string
          id?: string
          is_active?: boolean
          name?: string
          phone?: string | null
          position_id?: string | null
          role?: string
          tenant_id?: string
          updated_at?: string
          grade?: string
        }
        Relationships: [
          {
            foreignKeyName: "users_position_id_fkey"
            columns: ["position_id"]
            isOneToOne: false
            referencedRelation: "positions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "users_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      expert_portal_payments: {
        Row: {
          confirmed_at: string | null
          created_at: string | null
          engagement_id: string | null
          gross_amount: number | null
          id: string | null
          net_amount: number | null
          paid_at: string | null
          status: string | null
          tenant_name: string | null
          withholding_amount: number | null
        }
        Relationships: []
      }
    }
    Functions: {
      resync_project_cost_lines: {
        Args: { p_sheet_id: string; p_lines: Json }
        Returns: number
      }
      reorder_checklist_template_items: {
        Args: { p_ids: string[] }
        Returns: number
      }
      reorder_project_checklist_items: {
        Args: { p_ids: string[] }
        Returns: number
      }
      snapshot_tenant_usage: { Args: { target_date?: string }; Returns: number }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
