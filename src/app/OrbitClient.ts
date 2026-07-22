import { Client, Collection, GatewayIntentBits } from "discord.js";
import { Container } from "./container/Container";

import { Config } from "../database/config/Config";
import { LogCategory, Logger } from "../database/utils/Logger";

import { EventLoader } from "./loaders/EventLoader";
import { CommandLoader } from "./loaders/CommandLoader";

import { BaseCommand } from "./structures/BaseCommand";

import { CommandRegistrar } from "../discord/services/CommandRegistrar";
import { BaseButton } from "./structures/BaseButton";
import { ButtonLoader } from "./loaders/ButtonLoader";

import { SelectMenuLoader } from "./loaders/SelectMenuLoader";
import { BaseSelectMenu } from "./structures/BaseSelectMenu";

import { connectDatabase } from "../database/connection";
import { InteractionLoader } from "./loaders/InteractionLoader";

import { ComponentFactory } from "./ui/ComponentFactory";
import { StateManager } from "./ui/StateManager";
import { ViewManager } from "./ui/ViewManager";
import { Router } from "./ui/Router";
import { HomeView } from "../discord/ui/views/HomeView";

import { CategoriesListView } from "../discord/ui/views/catalog/CategoriesListView";
import { CategoryFormView } from "../discord/ui/views/catalog/CategoryFormView";
import { ProductsListView } from "../discord/ui/views/catalog/ProductsListView";
import { ProductFormView } from "../discord/ui/views/catalog/ProductFormView";
import { QuestionsEditorView } from "../discord/ui/views/catalog/QuestionsEditorView";
import { StockManageView } from "../discord/ui/views/catalog/StockManageView";

import { PanelRepository } from "../domain/repositories/PanelRepository";
import { PanelService } from "../domain/services/PanelService";
import { PanelsListView } from "../discord/ui/views/panels/PanelsListView";
import { PanelFormView } from "../discord/ui/views/panels/PanelFormView";
import { PanelEmbedEditorView } from "../discord/ui/views/panels/PanelEmbedEditorView";

import { CategoryRepository } from "../domain/repositories/CategoryRepository";
import { ServiceRepository } from "../domain/repositories/ServiceRepository";
import { CategoryService } from "../domain/services/CategoryService";
import { ServiceService } from "../domain/services/ServiceService";
import { CartRepository } from "../domain/repositories/CartRepository";
import { CartService } from "../domain/services/CartService";
import { OrderRepository } from "../domain/repositories/OrderRepository";
import { OrderService } from "../domain/services/OrderService";
import { CustomerRepository } from "../domain/repositories/CustomerRepository";
import { CustomerService } from "../domain/services/CustomerService";
import { TicketService } from "../domain/services/ticket/TicketService";
import { TicketRepository } from "../domain/repositories/TicketRepository"
import { TicketChannelService } from "../domain/services/ticket/TicketChannelService";

import { OrdersListView } from "../discord/ui/views/orders/OrdersListView";
import { OrderDetailView } from "../discord/ui/views/orders/OrderDetailView";

import { ConfigRepository } from "../domain/repositories/ConfigRepository";
import { ConfigService } from "../domain/services/ConfigService";
import { PaymentRepository } from "../domain/repositories/PaymentRepository";
import { PaymentRequestRepository } from "../domain/repositories/PaymentRequestRepository";
import { PaymentService } from "../domain/services/PaymentService";
import { PixConfigView } from "../discord/ui/views/config/PixConfigView";
import { PaymentMethodsView } from "../discord/ui/views/config/PaymentMethodsView";
import { PaymentApprovalConfigView } from "../discord/ui/views/config/PaymentApprovalConfigView";
import { MercadoPagoConfigView } from "../discord/ui/views/config/MercadoPagoConfigView";
import { MercadoPagoService } from "../domain/services/mercadopago/MercadoPagoService";
import { DeliveryRepository } from "../domain/repositories/DeliveryRepository";
import { RevisionRepository } from "../domain/repositories/RevisionRepository";
import { DeliveryService } from "../domain/services/DeliveryService";

import { CouponRepository } from "../domain/repositories/CouponRepository";
import { CouponService } from "../domain/services/CouponService";
import { CouponsListView } from "../discord/ui/views/admin/CouponsListView";
import { CouponFormView } from "../discord/ui/views/admin/CouponFormView";

import { LogRepository } from "../domain/repositories/LogRepository";
import { LogService } from "../domain/services/LogService";
import { LogsView } from "../discord/ui/views/admin/LogsView";

import { StatisticsService } from "../domain/services/StatisticsService";
import { StatisticsView } from "../discord/ui/views/admin/StatisticsView";

import { ClientProfileView } from "../discord/ui/views/admin/ClientProfileView";
import { SettingsView } from "../discord/ui/views/admin/SettingsView";

import { OrbitInteraction } from "./structures/OrbitInteraction";

import { UtilitiesHomeView } from "../discord/ui/views/utilities/UtilitiesHomeView";
import { MemberManagementView } from "../discord/ui/views/utilities/MemberManagementView";
import { AnnouncementView } from "../discord/ui/views/utilities/AnnouncementView";
import { MessageUtilityView } from "../discord/ui/views/utilities/MessageUtilityView";
import { ModerationView } from "../discord/ui/views/utilities/ModerationView";
import { RoleManagementView } from "../discord/ui/views/utilities/RoleManagementView";
import { ServerInfoView } from "../discord/ui/views/utilities/ServerInfoView";
import { MemberService } from "../domain/services/utilities/MemberService";
import { ModerationService } from "../domain/services/utilities/ModerationService";
import { AnnouncementService } from "../domain/services/utilities/AnnouncementService";
import { MessageService } from "../domain/services/utilities/MessageService";
import { UtilityService } from "../domain/services/utilities/UtilityService";

const factory = new ComponentFactory();
const stateManager = new StateManager();
const viewManager = new ViewManager(factory);
const categoryRepository = new CategoryRepository();
const serviceRepository = new ServiceRepository();
const panelRepository = new PanelRepository();
const panelService = new PanelService(panelRepository, serviceRepository, categoryRepository);
const categoryService = new CategoryService(categoryRepository);
const serviceService = new ServiceService(serviceRepository, categoryRepository);
const cartRepository = new CartRepository();
const cartService = new CartService(cartRepository, serviceRepository);
const customerRepository = new CustomerRepository();
const ticketRepository = new TicketRepository();
const customerService = new CustomerService();
const orderRepository = new OrderRepository();
const orderService = new OrderService(orderRepository, cartService, customerService);

const router = new Router(viewManager, stateManager);
const couponRepository = new CouponRepository();
const couponService = new CouponService(couponRepository);

const logRepository = new LogRepository();
const logService = new LogService(logRepository);

const statisticsService = new StatisticsService();

const configRepository = new ConfigRepository();
const configService = new ConfigService(configRepository);
const mercadopagoService = new MercadoPagoService(configService);
const paymentRepository = new PaymentRepository();
const paymentService = new PaymentService(paymentRepository, orderService, configService);

const deliveryRepository = new DeliveryRepository();
const revisionRepository = new RevisionRepository();
const deliveryService = new DeliveryService(
  deliveryRepository,
  revisionRepository,
  orderService,
  serviceRepository,
);

export class OrbitClient extends Client {
  public readonly commands = new Collection<string, BaseCommand>();

  public constructor() {
    super({
      intents: [GatewayIntentBits.Guilds],
    });
  }

  public readonly buttons = new Collection<string, BaseButton>();

  public readonly selectMenus = new Collection<string, BaseSelectMenu>();

  public readonly interactions = new Collection<string, OrbitInteraction>();

  public async start(): Promise<void> {
    try {
      viewManager.register(new HomeView(factory, router, configService));
      viewManager.register(new CategoriesListView(factory, router, categoryService));
      viewManager.register(new CategoryFormView(factory, router, categoryService));
      viewManager.register(new ProductsListView(factory, router, serviceService, categoryService));
      viewManager.register(new ProductFormView(factory, router, serviceService, categoryService, stateManager));
      viewManager.register(new QuestionsEditorView(factory, router, serviceService));
      viewManager.register(new StockManageView(factory, router, serviceService));
      viewManager.register(new PanelsListView(factory, router, panelService));
      viewManager.register(new PanelFormView(factory, router, panelService, serviceService, categoryService, stateManager, this));
      viewManager.register(new PanelEmbedEditorView(factory, router, panelService, stateManager));
      viewManager.register(new PixConfigView(factory, router, configService, stateManager));
      viewManager.register(new PaymentMethodsView(factory, router));
      viewManager.register(new PaymentApprovalConfigView(factory, router, configService));
      viewManager.register(new MercadoPagoConfigView(factory, router, mercadopagoService, stateManager));
      viewManager.register(new OrdersListView(factory, router, orderService));
      viewManager.register(new OrderDetailView(factory, router, orderService));
      viewManager.register(new CouponsListView(factory, router, couponService));
      viewManager.register(new CouponFormView(factory, router, couponService));
      viewManager.register(new LogsView(factory, router, logService));
      viewManager.register(new StatisticsView(factory, router, statisticsService));
      viewManager.register(new ClientProfileView(factory, router, customerService, orderService));
      viewManager.register(new SettingsView(factory, router, configService));

      const memberService = new MemberService();
      const moderationService = new ModerationService();
      const announcementService = new AnnouncementService();
      const messageService = new MessageService();
      const utilityService = new UtilityService();

      viewManager.register(new UtilitiesHomeView(factory, router));
      viewManager.register(new MemberManagementView(factory, router, memberService));
      viewManager.register(new AnnouncementView(factory, router, announcementService, this));
      viewManager.register(new MessageUtilityView(factory, router, messageService, this));
      viewManager.register(new ModerationView(factory, router, moderationService));
      viewManager.register(new RoleManagementView(factory, router));
      viewManager.register(new ServerInfoView(factory, router, utilityService));

      Container.register(ConfigService, configService);
      Container.register(PaymentService, paymentService);
      Container.register(ComponentFactory, factory);
      Container.register(StateManager, stateManager);
      Container.register(ViewManager, viewManager);
      Container.register(Router, router);
      Container.register(CategoryService, categoryService);
      Container.register(ServiceService, serviceService);
      Container.register(PanelService, panelService);
      Container.register(CartService, cartService);
      Container.register(OrderService, orderService);
      Container.register(CustomerService, customerService);
      Container.register(TicketRepository, ticketRepository);
      Container.register(TicketService, new TicketService());
      Container.register(TicketChannelService, new TicketChannelService());
      Container.register(OrderRepository, orderRepository);
      Container.register(DeliveryService, deliveryService);
      Container.register(CouponService, couponService);
      Container.register(LogService, logService);
      Container.register(StatisticsService, statisticsService);
      Container.register(MemberService, memberService);
      Container.register(ModerationService, moderationService);
      Container.register(AnnouncementService, announcementService);
      Container.register(MessageService, messageService);
      Container.register(UtilityService, utilityService);
      Container.register(MercadoPagoService, mercadopagoService);
      Container.register(PaymentRequestRepository, new PaymentRequestRepository());
      
      Logger.info(
        "Conectando ao banco de dados...",
        LogCategory.SYSTEM,
        "Application",
      );

      await connectDatabase();

      Logger.success(
        "Conexão com o banco de dados estabelecida.",
        LogCategory.SYSTEM,
        "Application",
      );

      Logger.info(
        "Inicializando Orbit Studio Manager...",
        LogCategory.SYSTEM,
        "Application",
      );

      Logger.info("Registrando eventos...", LogCategory.SYSTEM, "Application");

      const eventLoader = new EventLoader();

      await eventLoader.load(this);

      Logger.success("Eventos registrados.", LogCategory.SYSTEM, "Application");

      Logger.info("Carregando comandos...", LogCategory.SYSTEM, "Application");

      const commandLoader = new CommandLoader();

      await commandLoader.load(this);

      Logger.success("Comandos carregados.", LogCategory.SYSTEM, "Application");

      Logger.info(
        "Carregando interações...",
        LogCategory.SYSTEM,
        "Application",
      );

      const interactionLoader = new InteractionLoader();

      await interactionLoader.load(this);

      Logger.success(
        "Interações carregadas.",
        LogCategory.SYSTEM,
        "Application",
      );

      Logger.info("Carregando botões...", LogCategory.SYSTEM, "Application");

      const buttonLoader = new ButtonLoader();

      await buttonLoader.load(this);

      Logger.success("Botões carregados.", LogCategory.SYSTEM, "Application");

      Logger.info(
        "Carregando select menus...",
        LogCategory.SYSTEM,
        "Application",
      );

      const selectMenuLoader = new SelectMenuLoader();

      await selectMenuLoader.load(this);

      Logger.success(
        "Select menus carregados.",
        LogCategory.SYSTEM,
        "Application",
      );

      Logger.info(
        "Registrando comandos no Discord...",
        LogCategory.SYSTEM,
        "Application",
      );

      const commandRegistrar = new CommandRegistrar();

      await commandRegistrar.register(this);

      Logger.success(
        "Comandos registrados no Discord.",
        LogCategory.SYSTEM,
        "Application",
      );

      Logger.info(
        "Conectando ao Discord...",
        LogCategory.SYSTEM,
        "Application",
      );

      await this.login(Config.DISCORD_TOKEN);

      Logger.success(
        "Login realizado com sucesso.",
        LogCategory.SYSTEM,
        "Discord",
      );
    } catch (error) {
      Logger.error(
        "Falha ao inicializar a aplicação.",
        LogCategory.SYSTEM,
        "Application",
      );

      console.error(error);

      process.exit(1);
    }
  }
}
